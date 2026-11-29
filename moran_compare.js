import { app } from "/scripts/app.js";

const mpStyle = document.createElement("style");
mpStyle.textContent = `
  .moran-compare-root {
    display: flex; flex-direction: column;
    width: 100%; height: 100%; box-sizing: border-box;
    background: #0d1119; border-radius: 6px; overflow: hidden; user-select: none;
    cursor: grab; /* 提示可以拖拽平移 */
  }
  .moran-compare-root:active {
    cursor: grabbing;
  }
  .moran-stage {
    position: relative; flex: 1 1 auto; min-height: 0;
    overflow: hidden; background: #05070c;
  }
  .moran-layer {
    position: absolute; inset: 0; overflow: hidden;
  }
  .moran-img {
    position: absolute; inset: 0; width: 100%; height: 100%;
    pointer-events: none; display: block;
    object-fit: contain; object-position: center;
  }
  /* 对比线加宽热区 */
  .moran-line-wrap {
    position: absolute; top: 0; bottom: 0; left: 50%;
    width: 30px; transform: translateX(-50%);
    cursor: ew-resize; z-index: 10;
  }
  .moran-line {
    position: absolute; top: 0; bottom: 0; left: 50%; transform: translateX(-50%);
    width: 2px; background: #4a9eff;
    box-shadow: 0 0 10px rgba(74,158,255,.9);
    pointer-events: none;
  }
  .moran-handle {
    position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
    width: 30px; height: 30px; border-radius: 50%; background: #0d1119;
    border: 2px solid #4a9eff; display: flex; align-items: center; justify-content: center;
    font-size: 10px; color: #4a9eff; pointer-events: none;
  }
  .moran-tag {
    position: absolute; top: 8px; z-index: 11; background: rgba(0,0,0,.55);
    padding: 2px 8px; border-radius: 4px; font-size: 11px; pointer-events: none;
  }
  
  .moran-thumbs {
    display: flex; flex-direction: row; gap: 12px; padding: 12px; background: #141a26;
    overflow-x: auto; flex: 0 0 auto; 
    box-sizing: border-box; align-items: center;
    min-height: 128px; flex-shrink: 0;
    cursor: default;
  }
  .moran-thumbs::-webkit-scrollbar { height: 6px; }
  .moran-thumbs::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 3px; }
  
  .moran-thumb {
    width: 104px !important; height: 104px !important;
    min-width: 104px; min-height: 104px; flex: 0 0 auto;
    border-radius: 8px; overflow: hidden; cursor: pointer; 
    border: 3px solid #2a3245; position: relative;
    box-shadow: 0 4px 10px rgba(0,0,0,0.3);
  }
  .moran-thumb img { width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
  .moran-btn {
    background: #2a3245; color: #cfd6e4; border: 1px solid #3b475e;
    padding: 8px 16px; border-radius: 8px; cursor: pointer; font-size: 13px; 
    font-weight: bold; white-space: nowrap; flex: 0 0 auto;
    transition: all 0.2s;
  }
  .moran-btn:hover { background: #3b475e; color: #fff; }
`;
document.head.appendChild(mpStyle);

// ... 前面的 getCanvasImages 和 fetchImages 函数保持不变 ...
function getCanvasImages() {
  let urls = [];
  const nodes = app.graph._nodes || [];
  for (const node of nodes) {
    if (node.imgs && node.imgs.length > 0) {
      for (const img of node.imgs) {
        if (img.src && !urls.includes(img.src)) {
          if (img.src.includes("/view?") || img.src.startsWith("blob:")) {
            urls.push(img.src);
          }
        }
      }
    }
  }
  return urls;
}

async function fetchImages() {
  let urls = [];
  let seenFilenames = new Set();

  try {
    const r = await fetch("/history?max_items=80", { credentials: "same-origin" });
    const data = await r.json();
    for (const pid of Object.keys(data).reverse()) {
      const outs = data[pid].outputs || {};
      for (const nid of Object.keys(outs)) {
        const ims = outs[nid].images;
        if (!Array.isArray(ims)) continue;
        for (const im of ims) {
          if (!im?.filename || seenFilenames.has(im.filename)) continue;
          seenFilenames.add(im.filename);
          urls.push(`/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || "")}&type=${im.type || "output"}`);
        }
      }
    }
  } catch (e) { }

  const canvasUrls = getCanvasImages();
  for (const u of canvasUrls) {
    try {
      const urlObj = new URL(u, window.location.origin);
      const filename = urlObj.searchParams.get('filename');
      if (filename) {
        if (!seenFilenames.has(filename)) {
          seenFilenames.add(filename);
          urls.push(u);
        }
      } else {
         if (!urls.includes(u)) urls.push(u);
      }
    } catch (e) {
      if (!urls.includes(u)) urls.push(u);
    }
  }

  return urls;
}

app.registerExtension({
  name: "Moran.CompareNode",
  async nodeCreated(node) {
    if (node.comfyClass !== "MoranCompare") return;

    const state = { a: 0, b: 1, pos: 0.5 };
    let globalUrls = [];

    const container = document.createElement("div");
    container.className = "moran-compare-root";

    const stage = document.createElement("div");
    stage.className = "moran-stage";

    const layerB = document.createElement("div");
    layerB.className = "moran-layer";
    layerB.style.width = "50%"; 
    layerB.style.inset = "0 auto 0 0"; 
    
    const layerBInner = document.createElement("div");
    layerBInner.className = "moran-layer";
    layerBInner.style.width = "100%";
    
    const imgA = document.createElement("img");
    imgA.className = "moran-img";
    layerBInner.appendChild(imgA);
    layerB.appendChild(layerBInner);

    const layerA = document.createElement("div");
    layerA.className = "moran-layer";
    const imgB = document.createElement("img");
    imgB.className = "moran-img";
    layerA.appendChild(imgB);

    const lineWrap = document.createElement("div");
    lineWrap.className = "moran-line-wrap";
    const line = document.createElement("div");
    line.className = "moran-line";
    const handle = document.createElement("div");
    handle.className = "moran-handle";
    handle.innerHTML = "⇄";
    line.appendChild(handle);
    lineWrap.appendChild(line);

    stage.appendChild(layerA);
    stage.appendChild(layerB);
    stage.appendChild(lineWrap);

    const tagA = document.createElement("span");
    tagA.className = "moran-tag";
    tagA.style.left = "8px";
    tagA.style.color = "#7ee787";
    tagA.textContent = "A";

    const tagB = document.createElement("span");
    tagB.className = "moran-tag";
    tagB.style.right = "8px";
    tagB.style.color = "#ffa657";
    tagB.textContent = "B";

    stage.appendChild(tagA);
    stage.appendChild(tagB);

    const thumbsBox = document.createElement("div");
    thumbsBox.className = "moran-thumbs";
    
    const refreshBtn = document.createElement("button");
    refreshBtn.className = "moran-btn";
    refreshBtn.textContent = "刷新图片";
    thumbsBox.appendChild(refreshBtn);

    container.appendChild(stage);
    container.appendChild(thumbsBox);

    node.addDOMWidget("compare_ui", "compare_ui", container, {
      serialize: false,
      hideOnZoom: false, 
    });

    node.setSize([500, 400]);

    const applyRatio = () => {
      const sw = stage.clientWidth;
      if (sw <= 0) return;
      const x = Math.round(state.pos * sw);
      layerB.style.width = `${x}px`;
      layerBInner.style.width = `${sw}px`;
      lineWrap.style.left = `${x}px`;
    };

    const render = () => {
      if (!globalUrls.length) {
        tagA.textContent = "无图，请点击刷新";
        tagB.textContent = "";
        return;
      }
      
      if (globalUrls.length === 1) {
        state.a = 0;
        state.b = 0;
      } else {
         if (state.a >= globalUrls.length) state.a = 0;
         if (state.b >= globalUrls.length) state.b = globalUrls.length - 1;
      }

      const ua = globalUrls[state.a];
      const ub = globalUrls[state.b];
      if (!ua || !ub) return;

      if (imgA.getAttribute("src") !== ua) {
        imgA.onload = () => applyRatio(); 
        imgA.setAttribute("src", ua);
      }
      if (imgB.getAttribute("src") !== ub) {
        imgB.onload = () => applyRatio();
        imgB.setAttribute("src", ub);
      }

      tagA.textContent = `A`;
      tagB.textContent = `B`;
      
      applyRatio();
    };

    const renderThumbs = () => {
      Array.from(thumbsBox.children).forEach(c => {
        if (c !== refreshBtn) c.remove();
      });

      globalUrls.forEach((u, i) => {
        const isA = i === state.a, isB = i === state.b;
        const borderColor = isA ? "#7ee787" : isB ? "#ffa657" : "#2a3245";
        const opacity = (isA || isB) ? 1 : 0.6;
        
        const d = document.createElement("div");
        d.className = "moran-thumb";
        d.style.borderColor = borderColor;
        d.style.opacity = opacity;
        
        d.innerHTML = `<img src="${u}">`;
        if (isA) d.innerHTML += `<b style="position:absolute;right:2px;bottom:1px;font-size:10px;color:#7ee787">A</b>`;
        if (isB) d.innerHTML += `<b style="position:absolute;right:2px;bottom:1px;font-size:10px;color:#ffa657">B</b>`;

        d.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          if (i === state.a) return;
          state.b = state.a;
          state.a = i;
          state.pos = 0.5; 
          renderThumbs();
          render();
        });
        thumbsBox.appendChild(d);
      });
    };

    // ================= 核心突破：手动路由事件 =================
    
    // 1. 滚轮缩放劫持
    container.addEventListener("wheel", (e) => {
      // 如果是在下方缩略图滚动，不抢事件，留给内部滚动条
      if (e.target.closest('.moran-thumbs')) return;

      e.preventDefault();
      e.stopPropagation();

      // 直接调用底层 LiteGraph 的画布滚轮处理，与全局画布缩放一模一样
      if (app.canvas && app.canvas.processMouseWheel) {
        app.canvas.processMouseWheel(e);
      }
    }, { passive: false });

    // 2. 左键拖拽平移画布
    let isDraggingCanvas = false;
    let lastX = 0, lastY = 0;

    container.addEventListener("pointerdown", (e) => {
      // 如果点到的是对比线，或者底部的缩略图，就不平移
      if (e.target.closest('.moran-line-wrap') || e.target.closest('.moran-thumbs')) return;
      
      if (e.button === 0) {
        isDraggingCanvas = true;
        lastX = e.clientX;
        lastY = e.clientY;
        container.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    });

    container.addEventListener("pointermove", (e) => {
      if (!isDraggingCanvas) return;
      
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (app.canvas && app.canvas.ds) {
        app.canvas.ds.offset[0] += dx;
        app.canvas.ds.offset[1] += dy;
        app.canvas.setDirty(true, true);
      }
      e.preventDefault();
    });

    const endCanvasDrag = (e) => {
      if (isDraggingCanvas) {
        isDraggingCanvas = false;
        try { container.releasePointerCapture(e.pointerId); } catch(_) {}
      }
    };
    container.addEventListener("pointerup", endCanvasDrag);
    container.addEventListener("pointercancel", endCanvasDrag);

    // ==========================================================

    // 保留原本的滑动对比逻辑（只绑定在热区上）
    let draggingLine = false;
    const setRatioFromClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0) return;
      const p = (clientX - rect.left) / rect.width;
      state.pos = Math.min(1, Math.max(0, p));
      applyRatio();
    };

    lineWrap.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      draggingLine = true;
      lineWrap.setPointerCapture?.(e.pointerId);
      setRatioFromClientX(e.clientX);
      e.preventDefault();
      e.stopPropagation();
    });
    lineWrap.addEventListener("pointermove", (e) => {
      if (!draggingLine) return;
      setRatioFromClientX(e.clientX);
      e.preventDefault();
    });
    lineWrap.addEventListener("pointerup", (e) => {
      if (!draggingLine) return;
      draggingLine = false;
      try { lineWrap.releasePointerCapture?.(e.pointerId); } catch (_) {}
    });

    const ro = new ResizeObserver(() => applyRatio());
    ro.observe(stage);

    const initData = async () => {
      tagA.textContent = "加载中...";
      const urls = await fetchImages();
      if (urls.length > 0) {
        globalUrls = urls;
        state.a = 0;
        state.b = Math.min(1, urls.length - 1);
        state.pos = 0.5;
        renderThumbs();
        render();
      } else {
        tagA.textContent = "未发现任何图片";
      }
    };

    refreshBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      initData();
    });

    initData();

    const onRemoved = node.onRemoved;
    node.onRemoved = function() {
      ro.disconnect();
      onRemoved?.apply(this, arguments);
    };
  }
});