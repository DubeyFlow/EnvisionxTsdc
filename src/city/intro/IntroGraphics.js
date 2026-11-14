import { loadGSAP } from '../AnimationEngine.js';
export class IntroGraphics {
  constructor(root,{load=loadGSAP}={}){this.root=root;this.load=load;this.generation=0;}
  async start(){this.stop();const generation=this.generation;let gsap;try{gsap=await this.load();}catch{return;}if(!gsap||generation!==this.generation)return;
    this.context=gsap.context(()=>{
      this.timeline=gsap.timeline({paused:true});
      this.timeline.fromTo(this.root.querySelectorAll('[data-intro-letter]'),{yPercent:115,rotation:6},{yPercent:0,rotation:0,duration:.65,stagger:.065,ease:'power3.out',immediateRender:false},0)
        .fromTo(this.root.querySelectorAll('[data-type-line]'),{xPercent:-25,opacity:0},{xPercent:0,opacity:1,duration:.30,stagger:.08,ease:'power3.out',immediateRender:false},1.1)
        .fromTo(this.root.querySelector('[data-intro-stamp]'),{rotation:-12,scale:1.15},{rotation:-4,scale:1,duration:.5,ease:'power2.out',immediateRender:false},.8)
        .fromTo(this.root.querySelector('[data-car-title]'),{y:30,opacity:0},{y:0,opacity:1,duration:.5,ease:'power2.out',immediateRender:false},6.6);
    },this.root);
    this.seek(this.time||0);
  }
  seek(time){this.time=time;this.timeline?.time(time,true);}
  stop(){this.generation++;this.timeline?.kill();this.context?.revert();this.timeline=null;this.context=null;this.time=0;}
}
