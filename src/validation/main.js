import { AssetWorkbench } from './AssetWorkbench.js';
const select = document.querySelector('#asset-select');
let workbench;
try {
  const response = await fetch('data/neon-assets.json'); if (!response.ok) throw Error('Run scripts/prepare-neon-assets.mjs to generate the validation manifest.');
  const { assets } = await response.json(); if (!assets?.length) throw Error('No selected asset candidates configured.');
  select.replaceChildren(...assets.map(a => new Option(a.label, a.id))); select.disabled = false;
  workbench = new AssetWorkbench(document.querySelector('#viewport'), assets); document.querySelector('#fallback').hidden = true;
  const signal = workbench.abort.signal;
  select.addEventListener('change', () => void workbench.select(select.value), { signal });
  document.querySelector('#lighting').addEventListener('change', e => workbench.lighting(e.target.value), { signal });
  document.querySelector('#fit').addEventListener('click', () => workbench.fit(), { signal });
  document.querySelector('#play').addEventListener('click', () => workbench.setClip(document.querySelector('#clip').value, !workbench.playing), { signal });
  document.querySelector('#clip').addEventListener('change', e => workbench.setClip(e.target.value), { signal });
  document.querySelector('#bounds').addEventListener('change', e => { if (workbench.box) workbench.box.visible = e.target.checked; }, { signal });
  document.querySelector('#bones').addEventListener('change', e => { if (workbench.skeleton) workbench.skeleton.visible = e.target.checked; }, { signal });
  document.querySelector('#city-scale').addEventListener('change', e => workbench.scaleCar(e.target.checked), { signal });
  await workbench.select(assets[0].id);
} catch (error) { workbench?.dispose(); document.querySelector('#fallback').hidden = false; document.querySelector('#fallback').textContent = `Asset viewer unavailable: ${error.message}. The existing city remains accessible.`; select.disabled = true; }
