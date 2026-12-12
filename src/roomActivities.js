import {studyDesk} from './study.js';
import * as THREE from 'three';
import { carryPose } from './motion.js';

// 所有道具均留在活动分区，不随玩家瞬移至室外。
export function roomActivities(interiors,player,audio){
  const tray=new THREE.Group();
  function dish(geo,color,x,y,z){
    const part=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.55}));
    part.position.set(x,y,z);tray.add(part);
    return part;
  }
  dish(new THREE.BoxGeometry(.45,.024,.29),'#a8b7bc',0,0,0);
  dish(new THREE.CylinderGeometry(.09,.066,.084,20),'#f8f0df',-.101,.05,0);
  const food=dish(new THREE.SphereGeometry(.075,16,10),'#fff6db',-.101,.093,0);
  food.scale.y=.38;
  const dishFood=dish(new THREE.BoxGeometry(.14,.044,.18),'#997337',.098,.032,0);
  let room,stage='',time=0,ball=null,flight=null,dribble=0;
  const trigger=document.getElementById('room-action');
  const target=new THREE.Vector3();
  function select(){
    const {x,z}=player.pos;
    if(player.photoMode||interiors.activeId!==room)return '';
    if(player.sittingBench?.study&&!player.sitStart){
      return {laptop:'翻开书本',book:'查看手机',phone:'使用电脑'}[player.avatar.studyKind]||'使用电脑';
    }
    if(room==='canteen'){
      if(stage==='')return z< -5.35 && Math.abs(x)<10.7?'取餐':'';
      if(stage==='full'&&player.sittingBench)return '开始用餐';
      if(stage==='empty'&&!player.sittingBench&&Math.min(Math.hypot(x-10,z-7.9),Math.hypot(x+5,z-7.46))<2)return '归还餐盘';
    }
    if(room==='gym'&&!player.sittingBench&&!flight){
      if(!stage&&Math.hypot(x+10.2,z-8.6)<2)return '拿篮球';
      if(stage==='ball'&&Math.hypot(x+10.2,z-8.6)<2)return '归还篮球';
      if(stage==='ball'&&Math.abs(x)>6.1&&Math.abs(x)<11.35&&Math.abs(z)<4)return '投篮';
      if(stage==='floor'&&Math.hypot(x-ball.position.x,z-ball.position.z)<1.55)return '捡球';
    }
    return '';
  }
  function act(){
    const action=select();
    if(!action)return;
    if(player.sittingBench?.study){
      studyDesk(player.avatar,player.sittingBench,{'翻开书本':'book','查看手机':'phone','使用电脑':'laptop'}[action]);
      return;
    }
    if(action==='取餐'){
      stage='full';interiors.root.add(tray);food.visible=dishFood.visible=true;
    } else if(action==='开始用餐'){
      stage='eat';time=0;
    } else if(action==='归还餐盘'){
      stage='';tray.removeFromParent();
    } else if(action==='拿篮球'||action==='捡球'){
      if(!ball)ball=new THREE.Mesh(new THREE.SphereGeometry(.121,24,16),
        new THREE.MeshStandardMaterial({map:interiors._getBasketballTex(),roughness:.83}));
      interiors.root.add(ball);stage='ball';dribble=0;
    } else if(action==='归还篮球'){
      ball.removeFromParent();stage='';
    } else if(action==='投篮'){
      const x=Math.sign(player.pos.x)*12.25;
      const yaw=Math.atan2(player.pos.x-x,player.pos.z);
      player.avatarYaw=player.targetYaw=player.yaw=yaw;
      stage='release';time=0;
    }
  }
  trigger.onclick=act;
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyE'&&!e.repeat&&!e.target.matches?.('input,textarea'))act();
  });
  function update(dt){
    if(room!==interiors.activeId){
      room=interiors.activeId;stage='';flight=null;
      tray.removeFromParent();ball?.removeFromParent();
      trigger.classList.add('hidden');
    }
    if(room==='library'||room==='library5'){
      const action=select();
      trigger.classList.toggle('hidden',!action);
      trigger.disabled=!action;
      if(action&&trigger.textContent!=='E · '+action)trigger.textContent='E · '+action;
      return;
    }
    if(room!=='canteen'&&room!=='gym')return;
    const seat=player.sittingBench;
    const yaw=player.avatarYaw;
    const off=(out,y,right)=>target.set(
      player.pos.x-out*Math.sin(yaw)+right*Math.cos(yaw),player.pos.y+y,
      player.pos.z-out*Math.cos(yaw)-right*Math.sin(yaw));
    time+=dt;
    if(room==='canteen'&&stage){
      if(stage==='eat'){
        if(!seat)stage='full';
        else if(time>5.4){stage='empty';food.visible=dishFood.visible=false;}
      }
      tray.position.copy(off(seat ? .49 : .37,seat ? .815 : 1.03,0));
      tray.rotation.y=yaw;
      if(player.avatar?.root.visible)carryPose(player.avatar,tray.position,'tray',seat,stage==='eat'?time:0);
    }
    if(room==='gym'&&stage){
      if(stage==='ball'||stage==='release'){
        const next=dribble+dt*1.74;
        if(Math.floor(next)>Math.floor(dribble)&&stage==='ball')audio.playBounce();
        dribble=next;
        const t=Math.min(1,time/.36);
        ball.position.copy(stage==='ball'?off(.32,.13+3.9*(next%1)*(1-next%1),.33):off(.44,1.05+t*.89,0));
        if(player.avatar?.root.visible)carryPose(player.avatar,ball.position,stage,seat,0);
        if(stage==='release'&&t===1){
          const origin=ball.position.clone(),duration=1.14;
          const goal=new THREE.Vector3(Math.sign(origin.x)*12.25,3.05,0);
          const velocity=goal.sub(origin).divideScalar(duration);
          velocity.y+=4.905*duration;
          flight={velocity,age:0};stage='air';
        }
      }else if(flight){
        const v=flight.velocity;
        flight.age+=dt;
        const before=ball.position.y;
        ball.position.addScaledVector(v,dt);
        ball.position.y-=4.905*dt*dt;v.y-=9.81*dt;
        if(!flight.counted&&before>3.05&&ball.position.y<=3.05&&Math.hypot(Math.abs(ball.position.x)-12.25,ball.position.z)<.16){
          flight.counted=true;interiors.practiceScore++;
          interiors.recordBasket();
        }
        ball.rotation.z+=dt*6;
        if(flight.age>1.15){
          v.x*=Math.exp(-dt*11);v.z*=Math.exp(-dt*11);
        }
        if(ball.position.y<.125){
          ball.position.y=.125;
          v.y*=-.52;
          if(v.y<.7){flight=null;stage='floor';}
          else audio.playBounce();
        }
      }
    }
    const action=select();
    const tip=room==='canteen'?(stage==='empty'?'餐盘回收在出口旁':stage==='full'?'找空座用餐':stage==='eat'?'用餐中':''):
      stage==='ball'?'走近篮筐投篮':stage==='floor'?'走近篮球捡球':'';
    const text=action?'E · '+action:tip;
    if(trigger.textContent!==text)trigger.textContent=text;
    trigger.disabled=!action;
    trigger.classList.toggle('hidden',player.photoMode||!text);
  }
  return {update,act,select,get stage(){return stage;}};
}
