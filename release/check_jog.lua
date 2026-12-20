-- Simulate the Lab parameter cache and screen widgets, without Maschine hardware.
local page=0
local function noop() end
local function widget()
 return {style=function(w,s) w.title=s end,setSelected=function(w,s)w.selected=s end,
 setAttribute=function(w,k,v) w[k]=v end,setText=function(w,v)w.text=v end,
 setPos=noop,setEnabled=noop,setVisible=function(w,b) w.visible=b end}
end
package.preload['Scripts/Shared/Helpers/classy']=function() return function()return {}end end
for _,k in ipairs({'Pages/PageMaschine','Components/ScreenMaschine','Helpers/MaschineHelper'})do
 package.preload['Scripts/Shared/'..k]=noop
end
NHLController={setEncoderMode=function(self,m) self.mode=m end}
NI={HW={ENC_MODE_NONE=0,ENC_MODE_CONTROL=1},UTILS={Symbol=function(x)return x end},DATA={ParameterCache={
 getFocusPage=function()return page end,
 advanceFocusPage=function(_,forward)page=page+(forward and 1 or -1) end}},
 GUI={ParameterWidgetHelper={getValueString=function(p)return tostring(p)end}}}
MaschineHelper={getModulatedValueNormalized=function(p)return p end,isAutoWriting=noop}
local input=assert(io.open("panel/PanelPage.lua.in"))
local code=input:read("*a")
input:close()
local row='{'..string.rep('"Test",',254)..'"Last"}'
local catalog="{"..string.rep(row..",",22)..row.."}"
local Five=assert(load(code:gsub("__LOCAL_CATALOG__",catalog).."\nreturn Five"))()
PanelPage.getFocusPanel=function()return 'model72' end
local t=setmetatable({Controller={updateScreenButtonLEDs=noop},Screen={ScreenButton={}},
 Backgrounds={widget(),widget()},Values={},Knobs={},ParameterHandler={Parameters={}}},{__index=PanelPage})
for i=1,8 do t.Values[i]=widget() t.Knobs[i]=widget() t.Screen.ScreenButton[i]=widget() end

t.Ticks=0
NI.GUI.insertLabel=function()local w=widget() w.setNoAlign=noop return w end
local slot={}
NI.DATA.StateHelper={getFocusSlot=function()return slot end}
NI.DATA.ParameterAccess={addParameterWheelDelta=function(_,p,delta,fine,undo)
 p.v=math.max(0,math.min(1,p.v+delta/p.steps))
end}
MaschineHelper.getModulatedValueNormalized=function(p)return type(p)=='table' and p.v or p end
t.Controller.getShiftPressed=function()return false end

local mode=7
NHLController.getJogWheelMode=function()return mode end
NHLController.setJogWheelMode=function(_,m)mode=m end
NI.HW.JOGWHEEL_MODE_CUSTOM=5
NI.HW.BUTTON_WHEEL_LEFT=11
NI.HW.BUTTON_WHEEL_RIGHT=12
local shift=false
t.Controller.getShiftPressed=function()return shift end
local function choose(i)
 local btn=i==1 and 11 or 12
 t:onWheelDirection(true,btn)
 t:onWheelDirection(false,btn)
 assert(t.JogIndex==i and t.JogLights[2*i+1].visible and not t.JogLights[(3-i)*2+1].visible)
end
local function run(name,banks,size)
 t.Panel=name.."p1"
 local params={{v=0,steps=banks or size},{v=0,steps=size}}
 t.ParameterHandler.Parameters=params
 NI.GUI.ParameterWidgetHelper.getValueString=function(p) return p==params[1] and (math.floor(p.v*2+.5)+1).."/3 Test (32)" or "Patch" end
 NI.DATA.ParameterAccess.addParameterWheelDelta=function(_,p,d)
  local scale=p==params[1] and (name=="jn106" and 5 or name=="obxd" and 12) or 1
  p.v=math.max(0,math.min(1,p.v+d/(scale*p.steps)))
 end
 t:jogPage(t.Panel)
 assert(mode==5 and t.JogKey and t.JogIndex==1)
 local key=t.JogKey
 if key=="CC" then
  t:ccOpen(t.JogCount,false)
  local c=Five[name]
  if c.dynamic then c.size=name=="sq80" and 40 or 128 end
  params[1].steps=c.cap==2 and #c.banks-1 or c.size-1
  params[2].steps=c.size-1
 end
 local function tick()
  for n=1,28 do
   t.Ticks=t.Ticks+2
   if key=="JV" then t:jvBankFollow()
   elseif key~="M72" then t[key:lower().."Follow"](t) end
   t:jogTick()
  end
 end
 local function check(i,v)
  tick()
  local p=params[i]
  local got=math.floor(p.v*p.steps+.5)
  assert(got==v,name.." expected "..v.." got "..got)
 end
 choose(1)
 if t.JogCount==2 then
  shift=true t:onWheel(1) shift=false
  if key~="JV" then check(1,1) else tick() end
  t:onWheel(-1) check(1,0)
 end
 local i=t.JogCount
 choose(i)
 t[key.."Delta"]=-.09
 t:onWheel(1) check(i,1)
 t:onWheel(1) check(i,2)
 shift=true t:onWheel(-1) shift=false check(i,1)
 t:onWheel(-1) t:onWheel(-1) check(i,0)
 t:onWheel(2) check(i,2)
 t:onScreenEncoder(i,.001) check(i,3)
 shift=true
 t:onScreenEncoder(i,-.8) check(i,3)
 t:onScreenEncoder(i,-.8) check(i,2)
 shift=false
 t:onWheel(-5) check(i,0)
 -- Host delivers fractional values after two polls, even on reversal.
 local queue={}
 local function send(p,d)
  assert(#queue==0,name.." duplicate write")
  queue[1]={p,d,2}
 end
 NI.DATA.ParameterAccess.addParameterWheelDelta=function(_,p,d)send(p,d/128)end
 NI.DATA.ParameterAccess.addParameterEncoderDelta=function(_,p,d)send(p,d)end
 local function settle(expected)
  for n=1,40 do
   local q=queue[1]
   if q then
    q[3]=q[3]-1
    if q[3]==0 then q[1].v=math.max(0,math.min(1,q[1].v+q[2])) queue={} end
   end
   t.Ticks=t.Ticks+2
   if key=="JV" then t:jvBankFollow()
   elseif key~="M72" then t[key:lower().."Follow"](t) end
   t:jogTick()
   if not t[key.."Target"] then break end
  end
  assert(not t[key.."Target"] and #queue==0,name.." pending")
  check(i,expected)
 end
 t[key.."PatchWheel"]=nil
 t:onScreenEncoder(i,.001)
 assert(t[key.."Target"].target==1)
 settle(1)
 t:onWheel(4) t:onWheel(-2) t:onScreenEncoder(i,-.1)
 settle(2)
 t:onWheel(-9) settle(0)
 if key=="JV" then
  for n=1,254 do t:onWheel(1) settle(n) end
  t:onWheel(1) settle(254)
  for n=253,0,-1 do t:onWheel(-1) settle(n) end
 end
 choose(1)
 t:jogPage(nil)
 assert(not t:onWheel(1) and mode==7 and not t.JogLights[3].visible)
 print(name,"OK")
end
run("model72",nil,18)
run("soho101",nil,55)
run("jupe6",nil,40)
run("jn106",3,63)
run("obxd",1,63)
assert(Five.chipcore.size==64 and #Five.chipcore.labels==64 and #Five.chipcore.pages==11)
for k in pairs(Five) do run(k,1,63) end
run("minijv",22,254)
for _,k in ipairs({"dexed","oxzygen","soniqts12","mone","dfifty","nodalred2x"}) do run(k,2,31) end

-- Bank navigation with stepped, fractional and delayed host readback.
local function sweep(name,key,count,range,delay)
 local b,p={v=0},{v=.75}
 local queue={}
 local writes,resets=0,0
 t.Panel=name.."p1"
 t.ParameterHandler.Parameters={b,p}
 t:jogPage(t.Panel)
 local function current() return math.floor(b.v*(count-1)+.5) end
 NI.GUI.ParameterWidgetHelper.getValueString=function(param)
   return param==b and (current()+1).."/"..count.." Test (32)" or "Patch"
 end
 NI.DATA.ParameterAccess.addParameterWheelDelta=function(_,param,d,fine)
   if param==p then p.v=0 resets=resets+1 return end
   assert(fine==(key=="JV"),"unexpected wheel mode")
   writes=writes+1
   local function apply() b.v=math.max(0,math.min(1,b.v+d/range)) end
   if delay>0 then queue[#queue+1]={delay,apply} else apply() end
 end
 local function check(expected)
   if key=="JV" then
     assert(t.JVList.Count.text==string.format("%03d / %03d",expected+1,count))
   elseif key=="JN" or key=="OB" then
     assert(t[key.."Widgets"][4].text:find("64 PATCHES"))
   else
     local label=t[key.."Widgets"].Title.text
     assert(label=="BANK    /    "..(expected+1).." OF "..count,name.." "..label)
   end
   for step=1,8 do
     local pending=queue
     queue={}
     for _,entry in ipairs(pending) do
       entry[1]=entry[1]-1
       if entry[1]==0 then entry[2]() else queue[#queue+1]=entry end
     end
     t.Ticks=t.Ticks+2
     if key=="JV" then t:jvBankFollow() else t[key:lower().."Follow"](t) end
     if not t[key.."Target"] then break end
   end
   assert(current()==expected and not t[key.."Target"],name.." expected "..expected.." got "..current())
 end
 t:onWheel(1)
 if count==1 then check(0) assert(writes==0 and resets==0) t:jogPage(nil) return end
 check(1)
 assert(writes<=2)
 for bank=2,count-1 do t:onScreenEncoder(1,.01) check(bank) end
 t:onWheel(1) check(count-1)
 t:onWheel(-1) t:onWheel(-1) t:onWheel(1) check(math.max(0,count-3)+1)
 t:onWheel(-count) check(0)
 t:onWheel(3) check(math.min(3,count-1))
 assert(resets==((key=="JV" or key=="JN" or key=="OB") and 0 or 1))
 t:jogPage(nil)
end
local layouts={
 {"mone","MO",5},{"nodalred2x","NR",14},{"dexed","DX",33},{"oxzygen","OX",15},
 {"soniqts12","ST",3},{"dfifty","DF",1},{"dfifty","DF",6},
 {"jn106","JN",4},{"obxd","OB",2},{"ju08","CC",8},{"profit08","CC",2},{"sq80","CC",2},
 {"minijv","JV",23}
}
for _,delay in ipairs({0,1,2}) do
 for _,spec in ipairs(layouts) do
  for _,range in ipairs({math.max(1,spec[3]-1),100,128}) do sweep(spec[1],spec[2],spec[3],range,delay) end
 end
end
print("All BANK controls and 4D sweeps OK")

-- The patch must use the destination bank's size, including a one-patch bank.
for _,wheel in ipairs({true,false}) do
 local bank,patch={v=0},{v=0}
 t.Panel="monep1"
 t.ParameterHandler.Parameters={bank,patch}
 t:jogPage(t.Panel)
 local count={32,100,1}
 local function index() return math.floor(bank.v*2+.5)+1 end
 NI.GUI.ParameterWidgetHelper.getValueString=function(p)
  return p==bank and index().."/3 Test ("..count[index()]..")" or "Patch"
 end
 local pending={}
 NI.DATA.ParameterAccess.addParameterWheelDelta=function(_,p,d)
  local scale=p==bank and 2 or count[index()]-1
  assert(scale>0 and not pending[p])
  pending[p]=math.max(0,math.min(1,p.v+d/scale))
 end
 for dest=2,3 do
  if wheel then choose(1) t:onWheel(1) choose(2) t:onWheel(3)
  else
   t:onScreenEncoder(1,.01)
   t:onCapTouched(2,true)
   for n=1,3 do t:onScreenEncoder(2,.01) end
  end
  assert(t.JogPending and t.JogPending.steps==3)
  for n=1,6 do
   for p,v in pairs(pending) do p.v=v end
   pending={}
   t.Ticks=t.Ticks+2
   t:moFollow() t:jogTick()
  end
  assert(index()==dest and math.floor(patch.v*(count[dest]-1)+.5)==(dest==2 and 3 or 0))
  assert(not t.MOTarget and not t.JogPending)
 end
 t:jogPage(nil)
end
print("PATCH, SHIFT, delayed input, MINI-JV 255 positions and BANK to PATCH OK")
