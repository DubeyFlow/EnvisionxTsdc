import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Vector2 } from 'three';
// Same city renderer; HDR threshold bloom is High-only and never owns a RAF.
export class NightEffects {
  constructor(renderer,scene,camera){this.composer=new EffectComposer(renderer);this.renderPass=new RenderPass(scene,camera);this.bloom=new UnrealBloomPass(new Vector2(1,1),.19,.28,1.25);this.output=new OutputPass();this.composer.addPass(this.renderPass);this.composer.addPass(this.bloom);this.composer.addPass(this.output);}
  resize(width,height,dpr){this.composer.setPixelRatio(dpr);this.composer.setSize(width,height);}
  render(){this.composer.render();}
  dispose(){this.bloom.dispose();this.output.dispose();this.renderPass.dispose();this.composer.dispose();}
}
