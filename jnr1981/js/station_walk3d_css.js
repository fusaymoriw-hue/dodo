// 駅ウォーク3Dの見た目（CSS）。v15.78f2 station_walk3d.js から分けた（PLiCy の1ファイル500KB制限）
(function () {
  const FONT = '"Hiragino Sans","Yu Gothic","Noto Sans JP",sans-serif'; // station_walk3d.js と同じ
  const css = `
  #stWalk{position:fixed;inset:0;z-index:9500;background:#000;font-family:${FONT};color:#f8fafc;touch-action:none;user-select:none;-webkit-user-select:none}
  #stWalk .sw-cv{position:absolute;inset:0;width:100%;height:100%;display:block}
  #stWalk .sw-top{position:absolute;left:8px;right:8px;top:8px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none}
  #stWalk .sw-title{background:rgba(15,23,42,.82);border:1px solid #facc15;border-radius:10px;padding:6px 10px;font-weight:800;font-size:15px}
  #stWalk .sw-clock{font-size:13px;color:#fde68a;margin-left:4px}
  #stWalk .sw-title small{display:block;font-weight:500;font-size:11px;color:#cbd5e1}
  #stWalk .sw-film{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) 55%,rgba(20,12,4,.38) 100%)}
  #stWalk .sw-film::after{content:'';position:absolute;inset:0;background-image:var(--grain);opacity:.55;mix-blend-mode:overlay;animation:swGrain .5s steps(4) infinite}
  @keyframes swGrain{0%{background-position:0 0}25%{background-position:-37px 21px}50%{background-position:43px -17px}75%{background-position:-11px -41px}}
  @media (prefers-reduced-motion:reduce){#stWalk .sw-film::after{animation:none}}
  #stWalk .sw-lite{position:absolute;right:10px;bottom:100px;pointer-events:auto;background:rgba(15,23,42,.6);color:#e2e8f0;border:1px solid #64748b;border-radius:14px;font-size:12px;padding:4px 10px;cursor:pointer}
  #stWalk .sw-lite.warn{background:#fde68a;color:#1f2937;border-color:#f59e0b}
  #stWalk .sw-x{pointer-events:auto;background:rgba(15,23,42,.85);color:#fff;border:1px solid #64748b;border-radius:10px;font-size:18px;padding:6px 12px;cursor:pointer}
  #stWalk .sw-goal{position:absolute;left:8px;right:8px;top:66px;background:rgba(30,58,138,.88);border-radius:9px;padding:7px 10px;font-size:13.5px;font-weight:700;pointer-events:none;line-height:1.4}
  #stWalk .sw-goal:empty{display:none}
  #stWalk .sw-deps{position:absolute;right:8px;top:110px;width:min(330px,70vw);background:rgba(2,6,23,.74);border:1px solid #334155;border-radius:9px;padding:5px 8px;font-size:11.5px;line-height:1.55;pointer-events:none}
  #stWalk .sw-deps b{display:block;color:#93c5fd;font-size:11px}
  #stWalk .sw-deps span{color:#fde68a;font-weight:800}
  #stWalk .sw-deps em{font-style:normal;color:#f8fafc;font-weight:700}
  #stWalk .sw-deps i{font-style:normal;color:#86efac}
  #stWalk .sw-deps small{color:#94a3b8}
  #stWalk .sw-deps .me{background:rgba(250,204,21,.22);border-radius:5px;padding:0 3px}
  #stWalk .sw-toast{position:absolute;left:50%;top:108px;transform:translateX(-50%);max-width:86vw;background:rgba(15,23,42,.88);border:1.5px solid #facc15;border-radius:10px;padding:7px 14px;font-size:13.5px;font-weight:700;text-align:center;pointer-events:none;line-height:1.45;z-index:6}
  @media (min-width:641px){#stWalk:not(.m3-ride) .sw-toast{left:10px;right:348px;transform:none;width:fit-content;max-width:calc(100vw - 358px);margin:0 auto}}
  #stWalk .sw-ff{position:absolute;left:50%;top:55%;transform:translateX(-50%);background:rgba(2,6,23,.75);color:#fde68a;border-radius:20px;padding:6px 14px;font-weight:800;font-size:14px;pointer-events:none;animation:swb 1s infinite}
  @keyframes swb{50%{opacity:.5}}
  #stWalk .hidden{display:none!important}
  #stWalk .sw-act{position:absolute;left:50%;bottom:52px;transform:translateX(-50%);display:flex;gap:8px;flex-wrap:wrap;justify-content:center;max-width:92vw;align-items:center}
  #stWalk .sw-act button,#stWalk .sw-auto{background:#facc15;color:#111827;border:0;border-radius:10px;padding:12px 16px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)}
  #stWalk .sw-act button.hot{background:#22c55e;color:#052e16;animation:swp 1s infinite}
  @keyframes swp{50%{transform:scale(1.07)}}
  @media (max-width:640px){#stWalk:not(.m3-ride) .sw-act{bottom:158px;left:14px;right:148px;transform:none;max-width:none}#stWalk:not(.m3-ride) .sw-act button{padding:10px 12px;font-size:13.5px}#stWalk:not(.m3-ride) .sw-stick{width:100px;height:100px}#stWalk:not(.m3-ride) .sw-run{padding:9px 10px;font-size:12.5px}#stWalk:not(.m3-ride) .sw-auto{padding:10px 12px;font-size:13px}}
  #stWalk .sw-ctl{position:absolute;left:14px;right:14px;bottom:48px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none;gap:8px}
  #stWalk .sw-ctl-l{display:flex;align-items:flex-end;gap:8px}
  #stWalk .sw-stick{pointer-events:auto;width:112px;height:112px;border-radius:50%;background:rgba(255,255,255,.14);border:2px solid rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center;touch-action:none;transition:border-color 120ms,box-shadow 120ms}
  #stWalk .sw-stick.run{border-color:#fb923c;box-shadow:0 0 0 3px rgba(251,146,60,.28)}
  #stWalk .sw-knob{width:46px;height:46px;border-radius:50%;background:rgba(250,204,21,.9);transition:transform 40ms linear}
  #stWalk .sw-run{pointer-events:auto;background:rgba(15,23,42,.82);color:#f8fafc;border:1.5px solid #94a3b8;border-radius:10px;padding:10px 12px;font-size:13.5px;font-weight:800;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.4);white-space:nowrap}
  #stWalk .sw-run.on{background:#ea580c;color:#fff;border-color:#fed7aa}
  #stWalk.m3-ride .sw-run{display:none}
  #stWalk .sw-auto{pointer-events:auto;font-size:14px;background:#38bdf8}
  #stWalk .sw-memo{position:absolute;right:58px;top:12px;background:#7c2d12;color:#fff;border:1px solid #fdba74;border-radius:8px;padding:5px 9px;font-size:12px;font-weight:700;cursor:pointer;z-index:3}
  #stWalk .sw-memo-box p{font-size:13px;line-height:1.55;margin:8px 0}
  #stWalk .sw-memo-box ul{font-size:12.5px;line-height:1.5;margin:6px 0;padding-left:18px}
  #stWalk .sw-memo-box a{color:#1d4ed8}
  #stWalk .sw-note{position:absolute;left:8px;right:8px;bottom:6px;font-size:10px;color:#e2e8f0;background:rgba(2,6,23,.42);border-radius:5px;padding:2px 6px;text-shadow:0 1px 3px #000;pointer-events:none;line-height:1.35}
  #stWalk .sw-pick{position:absolute;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}
  #stWalk .sw-tk-box{background:#f5f0e1;color:#111827;border-radius:12px;padding:14px;width:min(440px,94vw);max-height:86vh;overflow:auto;display:flex;flex-direction:column;gap:7px}
  #stWalk .sw-tk-box .sub2{color:#57534e;font-size:11.5px}
  #stWalk .sw-tk-box button{border:1px solid #a8a29e;background:#fff;border-radius:9px;padding:9px 10px;font-size:15px;font-weight:700;text-align:left;cursor:pointer;color:#111827}
  #stWalk .sw-tk-box button .t{color:#b45309;font-weight:900}
  #stWalk .sw-tk-box button small{display:block;font-weight:500;color:#57534e;font-size:12px}
  #stWalk .sw-tk-box button.sub{background:#e7e5e4;text-align:center}
  #stWalk .sw-kouken{background:#f3d9a4;color:#3b2f1e;border-radius:6px;padding:8px 14px;font-family:"Hiragino Mincho ProN","Yu Mincho",serif;min-width:220px;border:2px dashed #8b6b3e;line-height:1.45}
  #stWalk .sw-kouken .big{font-size:20px;font-weight:900;margin:2px 0}
  #stWalk .sw-kouken .jnr{font-size:11px;margin-top:4px}
  #stWalk .sw-fade{position:absolute;inset:0;background:rgba(0,0,0,.86);display:flex;align-items:center;justify-content:center;text-align:center;font-size:17px;line-height:1.8;animation:swf 1.2s}
  #stWalk .sw-fade b{font-size:21px;color:#fde68a}
  @keyframes swf{from{opacity:0}to{opacity:1}}
  #btnWalkStation{background:#7c3aed!important;color:#fff!important}
  `;
  const stl = document.createElement('style'); stl.textContent = css; document.head.appendChild(stl);
})();
