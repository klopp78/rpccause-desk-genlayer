from pathlib import Path
import datetime
import hashlib
import json
import re
import pytest
from gltest.direct import VMContext, deploy_contract
ROOT=Path(__file__).resolve().parents[1]
P,R,X=['0x'+c*40 for c in '123']
BASE=1798425923
U,V='https://evidence.example.org/quota.txt','https://status.example.org/incident.txt'
QUOTA=(ROOT/'examples/quota.txt').read_text()
STATUS=(ROOT/'examples/status.txt').read_text()
OK=dict(scope_matches=True,quota_supported=True,incident_supported=False)

def pack(v):
    return json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=True)

def digest(v):
    return hashlib.sha256(pack(v).encode()).hexdigest()

def sender(vm,a):
    from genlayer import Address
    vm.sender=Address(a)

def warp(vm,t):
    import genlayer as gl
    dt=datetime.datetime.fromtimestamp(BASE+t,datetime.timezone.utc).isoformat()
    vm.warp(dt)
    gl.message.datetime=dt

def manifest(**kw):
    m=json.loads((ROOT/'public/fixture.json').read_text())
    m['reviewer']=R
    m['documents'][0]['url']=U
    m['documents'][1]['url']=V
    m.update(kw)
    return pack(m)

@pytest.fixture
def env():
    vm=VMContext()
    with vm.activate():
        c=deploy_contract(ROOT/'contracts/rpc_cause.py',vm)
        sender(vm,P);warp(vm,0)
        rid=c.file_case(manifest(),'fixture-001','-')
        yield vm,c,rid

def assess(env,result=OK,quota=QUOTA,status=STATUS,code=200):
    vm,c,rid=env
    sender(vm,R)
    vm.clear_mocks()
    vm.mock_web(re.escape(U),dict(status=code,body=quota))
    vm.mock_web(re.escape(V),dict(status=200,body=status))
    vm.mock_llm('RPCCAUSE_V1',json.dumps(json.dumps(result)))
    c.assess(rid)
    return json.loads(c.get_case(rid))

def test_full_lifecycle(env):
    vm,c,rid=env
    r=assess(env)
    assert r['assessment']['result']['classification']=='quota_supported'
    assert vm.run_validator()
    assert r['config_hash']==digest(r['config'])
    assert not c.effective(rid)
    sender(vm,P)
    assert c.acknowledge(rid)==digest(json.loads(c.get_case(rid)))
    assert c.effective(rid)
    assert json.loads(c.recent(0,20))==[rid]
    assert json.loads(c.recent(1,20))==[]
    c.withdraw(rid)
    assert not c.effective(rid)

@pytest.mark.parametrize('key,value',[
 ('classification','incident_supported'),('config_hash','0'*64),('reason','other'),
 ('extra',True),('claims',dict(OK,quota_supported=False))])
def test_validator_binds_results(env,key,value):
    vm,c,rid=env
    r=assess(env)['assessment']['result']
    r[key]=value
    assert not vm.run_validator(leader_result=pack(r))

@pytest.mark.parametrize('key',['url','observed','expected','state','status'])
def test_validator_binds_all_source_fields(env,key):
    vm,c,rid=env
    r=assess(env)['assessment']['result']
    r['snapshots'][1][key]='forged'
    assert not vm.run_validator(leader_result=pack(r))

@pytest.mark.parametrize('bad',[
 {},[],dict(OK,scope_matches=1),dict(OK,quota_supported='true'),
 dict(OK,quota_supported=True,scope_matches=False),
 dict(OK,quota_anchor='invented quota evidence'),
 dict(OK,incident_anchor='nonempty false anchor'),
 dict(OK,extra=True),dict(OK,classification='quota_supported')])
def test_strict_results_fail_closed(env,bad):
    vm,c,rid=env
    r=assess(env,bad)['assessment']['result']
    assert r['classification']=='inconclusive'
    assert r['reason']=='invalid_response'
    assert vm.run_validator()

@pytest.mark.parametrize('q,code',[(QUOTA+'changed',200),('',200),('x'*6001,200),(QUOTA,401)])
def test_source_failure_never_classifies_from_http_code(env,q,code):
    r=assess(env,quota=q,code=code)['assessment']['result']
    assert r['classification']=='inconclusive' and r['reason']=='unverified_source'

def test_ambiguous_and_mixed_are_explicit(env):
    r=assess(env,dict(OK,quota_supported=False))['assessment']['result']
    assert r['classification']=='inconclusive'
    assert r['reason']=='compared'
    assert not r['claims']['quota_supported']

def test_incident_support(env):
    vm,c,_=env
    incident=STATUS+'For this controlled fixture, a provider incident affected the endpoint in this interval.\n'
    m=json.loads(manifest())
    m['documents'][1]['text']=incident
    m['documents'][1]['anchor']='a provider incident affected the endpoint in this interval.'
    rid=c.file_case(pack(m),'incident-001','-')
    r=assess((vm,c,rid),dict(OK,quota_supported=False,incident_supported=True),status=incident)['assessment']['result']
    assert r['classification']=='incident_supported'

def test_mixed_support_is_not_silently_normalized(env):
    vm,c,_=env
    incident=STATUS+'A provider incident affected the endpoint in this interval.\n'
    m=json.loads(manifest());m['documents'][1]['text']=incident
    m['documents'][1]['anchor']='A provider incident affected the endpoint in this interval.'
    rid=c.file_case(pack(m),'mixed-001','-')
    r=assess((vm,c,rid),dict(OK,incident_supported=True),status=incident)['assessment']['result']
    assert r['classification']=='mixed_support' and vm.run_validator()

def test_permissions_and_replay(env):
    vm,c,rid=env
    with pytest.raises(Exception):c.assess(rid)
    sender(vm,X)
    for f in [c.acknowledge,c.withdraw,c.expire]:
        with pytest.raises(Exception):f(rid)
    assess(env)
    with pytest.raises(Exception):c.acknowledge(rid)
    with pytest.raises(Exception):c.assess(rid)
    sender(vm,P)
    c.acknowledge(rid)
    with pytest.raises(Exception):c.acknowledge(rid)
    with pytest.raises(Exception):c.file_case(manifest(),'fixture-001','-')

def test_revision_keeps_scope_and_history(env):
    vm,c,rid=env
    assess(env);sender(vm,P);c.acknowledge(rid)
    old=c.get_case(rid)
    new=c.file_case(manifest(observation='An updated description of the same incident.'),'revision-001',rid)
    assert c.current(rid)==new and not c.effective(rid)
    assert c.get_case(rid)==old
    assert json.loads(c.get_case(new))['assessment']=={}
    with pytest.raises(Exception):c.file_case(manifest(),'stale-001',rid)
    with pytest.raises(Exception):c.acknowledge(new)

def test_revision_rejects_scope_change(env):
    vm,c,rid=env
    for kw in [dict(service='OtherRPC'),dict(endpoint='https://rpc.other.org/'),dict(reviewer=X),dict(start=1798243201)]:
        with pytest.raises(Exception):c.file_case(manifest(**kw),'changed-scope',rid)

def test_expiry_recovery(env):
    vm,c,rid=env
    with pytest.raises(Exception):c.expire(rid)
    warp(vm,86400)
    sender(vm,R)
    with pytest.raises(Exception):c.assess(rid)
    sender(vm,P);c.expire(rid)
    assert json.loads(c.get_case(rid))['state']=='expired'
    assert not c.effective(rid)
    assert c.file_case(manifest(),'recovery-001',rid)==c.current(rid)

@pytest.mark.parametrize('kw',[
 dict(reviewer=P),dict(http_status=True),dict(http_status=200),dict(start=True),
 dict(end=BASE+1),dict(review_seconds=299),dict(review_seconds=True),
 dict(endpoint='https://user:secret@rpc.example.org/'),dict(endpoint='https://rpc.example.org/?apiKey=secret'),
 dict(endpoint='https://127.0.0.1/'),dict(endpoint='https://rpc.example.org:443/'),
 dict(endpoint='https://rpc.example.org\\@other.org/'),dict(documents=[]),
])
def test_invalid_input(env,kw):
    vm,c,rid=env
    with pytest.raises(Exception):c.file_case(manifest(**kw),'invalid-001','-')

def test_missing_timestamp(env):
    vm,c,rid=env
    import genlayer as gl
    gl.message.datetime=None
    with pytest.raises(Exception):c.withdraw(rid)

@pytest.mark.parametrize('value',['','invented evidence anchor'])
def test_precommitted_anchor_must_exist(env,value):
    vm,c,rid=env
    m=json.loads(manifest());m['documents'][0]['anchor']=value
    with pytest.raises(Exception):c.file_case(pack(m),'bad-anchor','-')

def test_validator_rejects_rewritten_anchor(env):
    vm,c,rid=env
    r=assess(env)['assessment']['result']
    assert r['claims']['quota_anchor']==json.loads(manifest())['documents'][0]['anchor']
    r['claims']['quota_anchor']='its monthly API quota was exhausted.'
    assert not vm.run_validator(leader_result=pack(r))
