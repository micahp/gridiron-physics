"""Run from the repository root with Playwright Python and Chromium."""
import os, threading, http.server, pathlib, statistics
from playwright.sync_api import sync_playwright

out=pathlib.Path('docs/saturday')
out.mkdir(exist_ok=True)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=srv.serve_forever,daemon=True).start()
p=sync_playwright().start()
b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--enable-unsafe-swiftshader','--use-gl=swiftshader'])
a=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
a.set_default_timeout(45000)
errors=[]
a.on('pageerror',lambda e:errors.append(e.stack))
a.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
a.goto('http://127.0.0.1:%d/saturday.html?seed=2026'%srv.server_port)
def shot(name):
 if name not in ['pass','rush','defense']:a.wait_for_timeout(230)
 a.screenshot(path=str(out/(name+'.jpg')),quality=85)
def tap(name):
 a.get_by_role('button',name=name).first.tap()
def wait(state):
 a.wait_for_function('s=>window.saturday?.phase===s',arg=state)
def touch(event,points):
 cdp.send('Input.dispatchTouchEvent',{'type':'touch'+event,'touchPoints':points})
cdp=a.context.new_cdp_session(a)
wait('menu')
a.wait_for_timeout(1200)
shot('portrait')
tap('Matchup')
shot('teams')
a.set_viewport_size({'width':844,'height':390})
tap('Back')
a.wait_for_timeout(700)
shot('menu')
for game in range(2):
 tap('Full game')
 wait('intro')
 tap('Skip intro')
 saw_input=False
 saw_kickoff=False
 for idx in range(100):
  wait('call')
  if not idx:shot('calls')
  defense=a.evaluate('saturday.game.side')
  name=('Zone blitz' if idx%2 else 'Man blitz') if defense else ('Slants' if idx%2 else 'Power R')
  pending=a.evaluate('saturday.game.pending')
  if pending:
   name={'kickoff':'Kickoff','xp':'Extra point','safety_kick':'Safety free kick'}[pending]
  elif a.get_by_text('Watch',exact=False).count():name='Watch'
  tap(name)
  wait('ready')
  special=a.evaluate('saturday.job.kick')
  if special and not defense:a.wait_for_function("document.querySelector('meter').value>.8")
  if pending=='kickoff':saw_kickoff=True
  if not idx:
   shot('ready')
   tap('Ⅱ')
   tap('Resume')
  if game:a.keyboard.press('Enter')
  else:tap('Kick' if special else 'Snap')
  wait('live')
  if name=='Slants':
   if game:a.keyboard.press('2')
   else:
    box=a.get_by_text('2 WR1').bounding_box()
    a.touchscreen.tap(box['x']+15,box['y']+15)
   shot('pass')
  elif not special:
   if game:
    a.keyboard.down('s' if defense else 'w')
    if defense:a.keyboard.press('q')
   else:
    stick={'x':128,'y':250,'id':1}
    touch('Start',[stick])
    stick['y']+=50 if defense else -50
    touch('Move',[stick])
    box=a.get_by_text('Sprint',exact=True).bounding_box()
    touch('Start',[stick,{'x':box['x']+20,'y':box['y']+20,'id':2}])
    a.wait_for_timeout(300)
    if not idx or defense:shot('defense' if defense else 'rush')
    touch('End',[])
  wait('dead')
  a.keyboard.up('s');a.keyboard.up('w')
  r=a.evaluate('saturday.result')
  print(game,idx,name,r.get('terminal'),r.get('pass'),errors[:1],flush=True)
  assert not errors
  if name=='Slants' and r.get('pass'):assert r['pass']['target_id']=='O.WR1'
  if not special and any(abs(v['input'].get('x',0))>.05 or abs(v['input'].get('y',0))>.05 or v['input'].get('target') for v in r['log']):saw_input=True
  if special:assert r['special']['status']=='complete',r
  print('metrics',a.evaluate('[saturday.inputToFrame,saturday.cost,saturday.memory]'),flush=True)
  if r.get('terminal') and r['terminal']['reason'] in ['touchdown','safety','field_goal','tackle']:shot(r['terminal']['reason'])
  period=a.evaluate('saturday.game.break')
  tap(period or 'Next play')
  if period=='Final':break
  if period:
   wait('break')
   if period=='Halftime':shot('halftime')
   tap('Continue')
 wait('final')
 assert saw_kickoff and saw_input
 assert a.get_by_text('You win').count() or a.get_by_text('You lose').count() or a.get_by_text('Tie game').count()
 shot('final'+str(game))
 print(a.evaluate('saturday.game'),flush=True)
 if game:
  tap('Rematch')
  wait('call')
  assert a.evaluate('saturday.game.score')==[0,0]
  tap('Ⅱ')
 tap('Menu')
tap('Practice')
tap('Red zone')
tap('FG')
wait('ready')
a.wait_for_function("document.querySelector('meter').value>.75")
a.keyboard.press('Enter')
wait('dead')
assert a.evaluate('saturday.result.special.status')=='complete'
made=a.evaluate("saturday.result.special.result.result==='made'")
if made:assert a.evaluate('saturday.game.score')==[3,0]
shot('field_goal')
tap('Next play')
for _ in range(6):
 pending=a.evaluate('saturday.game.pending')
 if not pending:break
 tap({'kickoff':'Kickoff','xp':'Extra point','safety_kick':'Safety free kick'}[pending])
 wait('ready')
 if not a.evaluate('saturday.game.side'):
  a.wait_for_function("document.querySelector('meter').value>.8")
 a.keyboard.press('Enter')
 wait('dead')
 tap('Next play')
assert not a.evaluate('saturday.game.pending')
if a.evaluate('saturday.game.side'):tap('Swap sides')
tap('Punt')
wait('ready')
a.keyboard.press('Enter')
wait('live')
a.keyboard.press('Escape')
wait('paused')
tap('Resume')
wait('dead')
assert a.evaluate("saturday.result.special.kind==='punt' && saturday.result.special.status==='complete'")
assert not errors
print('Median rendered frame interval',statistics.median(a.evaluate('saturday.times')))
b.close()
p.stop()
