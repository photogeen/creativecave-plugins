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
local row='{"Test 1","Test 2","Test 3"}'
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
  params[1].steps=c.cap==2 and #c.banks-1 or c.size-1
  params[2].steps=c.size-1
 end
 local function tick()
  for n=1,28 do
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
for k in pairs(Five) do run(k,1,63) end
run("minijv",22,254)
for _,k in ipairs({"dexed","oxzygen","soniqts12","mone","dfifty","nodalred2x"}) do run(k,2,31) end
