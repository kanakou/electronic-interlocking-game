// Authentic Japanese Mosaic Electronic Interlocking Panel Renderer
// (実物準拠：マンセル 7.5BG 4/2 青緑モザイク盤面・黒色線路スリット・照光式押ボタン・列番窓)

window.Renderer = (function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (text !== null) node.textContent = text;
    return node;
  }

  class PanelRenderer {
    constructor(svgEl, handlers) {
      this.svg = svgEl;
      this.handlers = handlers;

      this.layers = {
        bg: svgEl.querySelector('#layer-bg'),
        platforms: svgEl.querySelector('#layer-platforms'),
        tracksBase: svgEl.querySelector('#layer-tracks-base'),
        preview: svgEl.querySelector('#layer-route-preview'),
        locked: svgEl.querySelector('#layer-tracks-locked'),
        occupied: svgEl.querySelector('#layer-tracks-occupied'),
        turnouts: svgEl.querySelector('#layer-turnouts'),
        signals: svgEl.querySelector('#layer-signals'),
        trains: svgEl.querySelector('#layer-trains'),
        buttons: svgEl.querySelector('#layer-buttons')
      };

      this.signalNodes = {};
      this.turnoutNodes = {};
      this.entranceBtnNodes = {};
      this.exitBtnNodes = {};
      this.trackBaseNodes = {};
      this.flashTrackId = null;
      this.flashUntil = 0;

      this.resetRenderCache();
      this.ensureDefs();
      this.buildStaticBoard();
    }

    resetRenderCache() {
      this.cache = {
        turnouts: {},
        signals: {},
        previewKey: null,
        lockedKey: null,
        occKey: null,
        btnKey: null,
        approachPillsKey: null
      };
      this.trainNodes = {};
      this.cachedApproachPills = [];
      this.approachPillGroup = null;
      if (this.layers && this.layers.trains) {
        this.layers.trains.innerHTML = '';
      }
    }

    hasActiveFlash(now) {
      return !!(this.flashTrackId && now < this.flashUntil);
    }

    ensureDefs() {
      const defs = this.svg.querySelector('defs');
      if (!defs) return;
      if (defs.querySelector('#mosaic-tile')) return;

      // Mosaic interlocking panel tile pattern (モザイクパネル目地 32x32)
      const pattern = el('pattern', {
        id: 'mosaic-tile',
        width: 32,
        height: 32,
        patternUnits: 'userSpaceOnUse'
      });
      pattern.appendChild(el('rect', {
        width: 32, height: 32, fill: '#2e4a48'
      }));
      // Subtle top/left highlight & bottom/right tile seam
      pattern.appendChild(el('path', {
        d: 'M 0 32 L 0 0 L 32 0',
        fill: 'none', stroke: 'rgba(255,255,255,0.055)', 'stroke-width': 1
      }));
      pattern.appendChild(el('path', {
        d: 'M 32 0 L 32 32 L 0 32',
        fill: 'none', stroke: 'rgba(0,0,0,0.28)', 'stroke-width': 1.2
      }));
      defs.appendChild(pattern);

      // Metallic bezel gradient for pushbuttons
      const bezelGrad = el('linearGradient', { id: 'metal-bezel', x1: '0', y1: '0', x2: '0', y2: '1' });
      bezelGrad.appendChild(el('stop', { offset: '0%', 'stop-color': '#96a8b0' }));
      bezelGrad.appendChild(el('stop', { offset: '50%', 'stop-color': '#4d5c63' }));
      bezelGrad.appendChild(el('stop', { offset: '100%', 'stop-color': '#263036' }));
      defs.appendChild(bezelGrad);
    }

    flashConflictTrack(trackId) {
      if (!trackId) return;
      this.flashTrackId = trackId;
      this.flashUntil = performance.now() + 1100;
    }

    rebuildBoard() {
      this.signalNodes = {};
      this.turnoutNodes = {};
      this.entranceBtnNodes = {};
      this.exitBtnNodes = {};
      this.trackBaseNodes = {};
      this.flashTrackId = null;
      this.flashUntil = 0;

      const stage = STATION.getStage();
      this.svg.setAttribute('viewBox', stage.viewBox);
      this.resetRenderCache();

      this.buildStaticBoard();
    }

    buildStaticBoard() {
      const stage = STATION.getStage();
      const W = stage.vbW;
      const H = stage.vbH;
      const decor = stage.boardDecor;

      // 1. Mosaic Panel Background + Engraved Nameplates + Corner Screws
      this.layers.bg.innerHTML = '';

      this.layers.bg.appendChild(el('rect', {
        x: 4, y: 4, width: W - 8, height: H - 8, rx: 5,
        fill: 'url(#mosaic-tile)',
        stroke: '#162423', 'stroke-width': 3
      }));

      this.layers.bg.appendChild(el('rect', {
        x: 14, y: 14, width: W - 28, height: H - 28, rx: 2,
        fill: 'none', stroke: 'rgba(220, 238, 236, 0.28)', 'stroke-width': 1.2
      }));

      [[24, 24], [W - 24, 24], [24, H - 24], [W - 24, H - 24]].forEach(([sx, sy]) => {
        this.layers.bg.appendChild(el('circle', {
          cx: sx, cy: sy, r: 5, fill: '#4e5f66', stroke: '#192326', 'stroke-width': 1.2
        }));
        this.layers.bg.appendChild(el('line', {
          x1: sx - 3, y1: sy - 2, x2: sx + 3, y2: sy + 2,
          stroke: '#1b2629', 'stroke-width': 1.3
        }));
      });

      // Station Nameplates
      decor.stationPlates.forEach((sp) => {
        const g = el('g');
        g.appendChild(el('rect', {
          x: sp.cx - sp.w / 2, y: 18, width: sp.w, height: 26, rx: 3,
          fill: '#13191b', stroke: '#9db4b2', 'stroke-width': 1.4
        }));
        g.appendChild(el('circle', { cx: sp.cx - sp.w / 2 + 10, cy: 31, r: 2, fill: '#9db4b2' }));
        g.appendChild(el('circle', { cx: sp.cx + sp.w / 2 - 10, cy: 31, r: 2, fill: '#9db4b2' }));
        g.appendChild(el('text', {
          x: sp.cx, y: 36, fill: '#f0f7f6', 'font-size': 13, 'font-weight': 800,
          'text-anchor': 'middle', 'letter-spacing': '0.18em'
        }, sp.text));
        this.layers.bg.appendChild(g);
      });

      // Extra labels (e.g. BT1 block nameplate)
      (decor.extraLabels || []).forEach((lb) => {
        this.layers.bg.appendChild(el('rect', {
          x: lb.x, y: lb.y, width: lb.w, height: lb.h, rx: 2,
          fill: '#162423', stroke: '#6c8d8a', 'stroke-width': 1
        }));
        this.layers.bg.appendChild(el('text', {
          x: lb.x + lb.w / 2, y: lb.y + 16, fill: '#bce3de', 'font-size': 11, 'font-weight': 800,
          'text-anchor': 'middle', 'letter-spacing': '0.06em'
        }, lb.text));
      });

      // Adjacent station direction nameplates
      decor.dirPlates.forEach((dp) => {
        const g = el('g');
        g.appendChild(el('rect', {
          x: dp.x, y: dp.y, width: dp.w, height: 24, rx: 2,
          fill: '#151d1f', stroke: '#88a3a0', 'stroke-width': 1.2
        }));
        g.appendChild(el('text', {
          x: dp.x + dp.w / 2, y: dp.y + 16, fill: '#e6f2f0', 'font-size': 10.5, 'font-weight': 800,
          'text-anchor': 'middle', 'letter-spacing': '0.04em'
        }, dp.text));
        this.layers.bg.appendChild(g);
      });

      // 2. Platforms
      this.layers.platforms.innerHTML = '';
      decor.platforms.forEach((pf) => {
        const g = el('g');
        g.appendChild(el('rect', {
          x: pf.x, y: pf.y, width: pf.w, height: pf.h, rx: 2,
          fill: pf.isFreight ? 'rgba(24, 34, 33, 0.72)' : '#213635',
          stroke: pf.isFreight ? '#d6a44b' : '#b7d1ce',
          'stroke-width': pf.isFreight ? 1.4 : 1.6,
          'stroke-dasharray': pf.isFreight ? '6 4' : 'none'
        }));
        if (!pf.isFreight) {
          g.appendChild(el('line', {
            x1: pf.x + 2, y1: pf.y + pf.h - 3, x2: pf.x + pf.w - 2, y2: pf.y + pf.h - 3,
            stroke: 'rgba(245, 198, 66, 0.55)', 'stroke-width': 2
          }));
        }
        const lw = pf.labelW || 120;
        const lh = Math.min(22, pf.h - 10);
        const ly = pf.y + (pf.h - lh) / 2;
        g.appendChild(el('rect', {
          x: pf.x + 8, y: ly, width: lw, height: lh, rx: 2,
          fill: '#131b1c', stroke: pf.isFreight ? '#b8862d' : '#6f8d8a', 'stroke-width': 1
        }));
        g.appendChild(el('text', {
          x: pf.x + 8 + lw / 2, y: ly + lh - 6,
          fill: pf.isFreight ? '#fcd34d' : '#e6f2f0',
          'font-size': 10.5,
          'font-weight': 800,
          'text-anchor': 'middle'
        }, pf.title));
        this.layers.platforms.appendChild(g);
      });

      // 3. Base Tracks — Authentic Black Recessed Slit Channels with White Rail Outline
      this.layers.tracksBase.innerHTML = '';
      Object.values(STATION.TRACKS).forEach((track) => {
        const g = el('g', { 'data-track': track.id });
        // Outer white/silver track border (線路輪郭線)
        track.segments.forEach((seg) => {
          g.appendChild(el('line', {
            x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2,
            stroke: '#b8cfcc', 'stroke-width': 11, 'stroke-linecap': 'butt'
          }));
        });
        // Inner dark unlit optical slit (黒色軌道スリット)
        track.segments.forEach((seg) => {
          g.appendChild(el('line', {
            x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2,
            stroke: '#161e1e', 'stroke-width': 7.5, 'stroke-linecap': 'butt'
          }));
        });

        // Engraved Track Circuit Nameplate (軌道回路名 銘板)
        const lw = Math.max(38, track.shortName.length * 10 + 14);
        g.appendChild(el('rect', {
          x: track.labelPos.x - lw / 2,
          y: track.labelPos.y - 11,
          width: lw,
          height: 15,
          rx: 2,
          fill: '#141d1e',
          stroke: '#64807e',
          'stroke-width': 0.9
        }));
        g.appendChild(el('text', {
          x: track.labelPos.x,
          y: track.labelPos.y,
          fill: '#d5e6e4',
          'font-size': 10,
          'font-weight': 800,
          'font-family': 'var(--font-mono)',
          'text-anchor': 'middle'
        }, track.shortName));
        this.trackBaseNodes[track.id] = g;
        this.layers.tracksBase.appendChild(g);
      });

      // Track circuit insulation joints (軌道回路絶縁継目)
      decor.joints.forEach(([jx, jy]) => {
        this.layers.tracksBase.appendChild(el('line', {
          x1: jx, y1: jy - 10, x2: jx, y2: jy + 10,
          stroke: '#0d1414', 'stroke-width': 4
        }));
        this.layers.tracksBase.appendChild(el('line', {
          x1: jx, y1: jy - 10, x2: jx, y2: jy + 10,
          stroke: '#e2f0ee', 'stroke-width': 1.4
        }));
      });

      // 4. Turnout indicators (転てつ器表示 — 定位N/反位R)
      this.layers.turnouts.innerHTML = '';
      Object.values(STATION.TURNOUTS).forEach((to) => {
        const g = el('g');
        const blade = el('line', {
          x1: to.x, y1: to.y, x2: to.normalEnd.x, y2: to.normalEnd.y,
          stroke: '#e6f7f5', 'stroke-width': 3.5, 'stroke-linecap': 'round'
        });
        const pivot = el('circle', {
          cx: to.x, cy: to.y, r: 4.5,
          fill: '#131c1c', stroke: '#d6e8e6', 'stroke-width': 1.4
        });
        const tagBg = el('rect', {
          x: to.labelPos.x - 15, y: to.labelPos.y - 10, width: 30, height: 14, rx: 2,
          fill: '#141c1d', stroke: '#6d8a87', 'stroke-width': 1
        });
        const label = el('text', {
          x: to.labelPos.x, y: to.labelPos.y + 0.5,
          fill: '#e2f5f2', 'font-size': 9.5, 'font-weight': 800,
          'font-family': 'var(--font-mono)', 'text-anchor': 'middle'
        }, `${to.id}N`);
        g.appendChild(blade);
        g.appendChild(pivot);
        g.appendChild(tagBg);
        g.appendChild(label);
        this.turnoutNodes[to.id] = { blade, label, tagBg, def: to };
        this.layers.turnouts.appendChild(g);
      });

      // 5. Physical Signal Lamp Modules with crisp connecting lines to Entrance Buttons
      this.layers.signals.innerHTML = '';
      Object.values(STATION.SIGNALS).forEach((sig) => {
        const g = el('g');
        // Crisp schematic white leader line connecting signal head to its Entrance Button
        const leader = el('line', {
          x1: sig.x, y1: sig.y - 7,
          x2: sig.btnPos.x, y2: sig.btnPos.y + 14,
          stroke: 'rgba(220, 238, 236, 0.55)', 'stroke-width': 1.4, 'stroke-dasharray': '3 3'
        });
        g.appendChild(leader);

        const dirSign = sig.dir === 'R' ? 1 : -1;
        const isShunt = sig.kind === 'shunt';
        const mastStroke = isShunt ? '#b8b0d8' : '#d0e3e1';

        let box, redLens, yellowLens = null, greenLens = null, whiteLens = null, plate, sigLabel;

        if (isShunt) {
          // Shunting Signal Head (入換信号機：実物準拠のL字柱＋横棒＋角丸筐体＋赤/白2灯)
          const mastX = sig.x - 19 * dirSign;
          const headRearX = sig.x - 13 * dirSign;
          // Base foot + Vertical mast + Horizontal bracket arm (横棒)
          g.appendChild(el('line', {
            x1: mastX - 4, y1: sig.y + 14, x2: mastX + 4, y2: sig.y + 14,
            stroke: mastStroke, 'stroke-width': 2
          }));
          g.appendChild(el('line', {
            x1: mastX, y1: sig.y - 1.5, x2: mastX, y2: sig.y + 14,
            stroke: mastStroke, 'stroke-width': 2.2
          }));
          g.appendChild(el('line', {
            x1: mastX, y1: sig.y - 1.5, x2: headRearX, y2: sig.y - 1.5,
            stroke: mastStroke, 'stroke-width': 2.2
          }));

          box = el('rect', {
            x: sig.x - 13, y: sig.y - 9.5, width: 26, height: 16, rx: 3,
            fill: '#11131a', stroke: '#a78bfa', 'stroke-width': 1.5
          });
          g.appendChild(box);

          redLens = el('circle', {
            cx: sig.x - 5 * dirSign, cy: sig.y - 1.5, r: 4.0,
            fill: '#ff2a2a', stroke: '#ff2a2a', 'stroke-width': 1.8, 'stroke-opacity': 0.45
          });
          whiteLens = el('circle', {
            cx: sig.x + 5 * dirSign, cy: sig.y - 1.5, r: 4.0,
            fill: '#23272e'
          });
          g.appendChild(redLens);
          g.appendChild(whiteLens);

          const plateW = 26;
          const badgeX = sig.dir === 'R' ? sig.x + 16 : sig.x - 16 - plateW;
          plate = el('rect', {
            x: badgeX, y: sig.y - 8, width: plateW, height: 14, rx: 2,
            fill: '#161426', stroke: '#a78bfa', 'stroke-width': 1
          });
          sigLabel = el('text', {
            x: badgeX + plateW / 2, y: sig.y + 2.5,
            fill: '#e9d5ff', 'font-size': 9.5, 'font-weight': 800,
            'font-family': 'var(--font-mono)', 'text-anchor': 'middle'
          }, sig.id);
          g.appendChild(plate);
          g.appendChild(sigLabel);
        } else {
          // Main-line 3-Aspect Signal Head (本線信号機：実物準拠のL字柱＋横棒＋丸型筐体＋赤・黄・青)
          const mastX = sig.x - 23 * dirSign;
          const headRearX = sig.x - 17 * dirSign;
          // Base foot + Vertical mast + Horizontal bracket arm (横棒)
          g.appendChild(el('line', {
            x1: mastX - 4, y1: sig.y + 14, x2: mastX + 4, y2: sig.y + 14,
            stroke: mastStroke, 'stroke-width': 2
          }));
          g.appendChild(el('line', {
            x1: mastX, y1: sig.y - 1.5, x2: mastX, y2: sig.y + 14,
            stroke: mastStroke, 'stroke-width': 2.2
          }));
          g.appendChild(el('line', {
            x1: mastX, y1: sig.y - 1.5, x2: headRearX, y2: sig.y - 1.5,
            stroke: mastStroke, 'stroke-width': 2.2
          }));

          box = el('rect', {
            x: sig.x - 17, y: sig.y - 9.5, width: 34, height: 16, rx: 8,
            fill: '#0f1415', stroke: '#c5dad8', 'stroke-width': 1.5
          });
          g.appendChild(box);

          redLens = el('circle', {
            cx: sig.x - 10 * dirSign, cy: sig.y - 1.5, r: 3.9,
            fill: '#ff2a2a', stroke: '#ff2a2a', 'stroke-width': 1.8, 'stroke-opacity': 0.45
          });
          yellowLens = el('circle', {
            cx: sig.x, cy: sig.y - 1.5, r: 3.9,
            fill: '#2b2410'
          });
          greenLens = el('circle', {
            cx: sig.x + 10 * dirSign, cy: sig.y - 1.5, r: 3.9,
            fill: '#14261c'
          });
          g.appendChild(redLens);
          g.appendChild(yellowLens);
          g.appendChild(greenLens);

          const plateW = 24;
          const badgeX = sig.dir === 'R' ? sig.x + 20 : sig.x - 20 - plateW;
          plate = el('rect', {
            x: badgeX, y: sig.y - 8, width: plateW, height: 14, rx: 2,
            fill: '#111819', stroke: '#9db6b3', 'stroke-width': 1
          });
          sigLabel = el('text', {
            x: badgeX + plateW / 2, y: sig.y + 2.5,
            fill: '#f1f7f6', 'font-size': 10, 'font-weight': 800,
            'font-family': 'var(--font-mono)', 'text-anchor': 'middle'
          }, sig.id);
          g.appendChild(plate);
          g.appendChild(sigLabel);
        }

        this.signalNodes[sig.id] = { redLens, yellowLens, greenLens, whiteLens, isShunt, box, leader, sigLabel, plate, def: sig };
        this.layers.signals.appendChild(g);
      });

      // 6. Tactile Illuminated Pushbuttons (照光式押ボタン — 始点・終点)
      this.layers.buttons.innerHTML = '';

      // Entrance buttons (盤面上の赤つまみ型 始点てこ — 実物同様に回転するミニつまみ付き)
      Object.values(STATION.SIGNALS).forEach((sig) => {
        const g = el('g', {
          class: 'nx-btn nx-entrance',
          'data-signal': sig.id,
          role: 'button',
          tabindex: '0'
        });
        const bw = 72;
        const bh = 30;
        const bx = sig.btnPos.x - bw / 2;
        const by = sig.btnPos.y - bh / 2;

        // Outer metallic bezel
        g.appendChild(el('rect', {
          x: bx - 2, y: by - 2, width: bw + 4, height: bh + 4, rx: 16,
          fill: 'url(#metal-bezel)', stroke: '#101819', 'stroke-width': 1.2
        }));
        // Inner dark housing
        g.appendChild(el('rect', {
          class: 'btn-cap',
          x: bx, y: by, width: bw, height: bh, rx: 14,
          fill: '#182224', stroke: '#7f9996', 'stroke-width': 1.3
        }));

        // Miniature rotating red rotary knob icon on the left side of the badge
        const kx = bx + 15;
        const ky = sig.btnPos.y;
        g.appendChild(el('circle', {
          cx: kx, cy: ky, r: 10,
          fill: '#232e31', stroke: '#8ca3a0', 'stroke-width': 1.1
        }));
        const miniKnob = el('g', {
          class: 'mini-knob-rotor',
          transform: `translate(${kx}, ${ky}) rotate(0)`
        });
        miniKnob.appendChild(el('polygon', {
          points: '0,-8.5 4.2,-2.5 3.4,7.5 -3.4,7.5 -4.2,-2.5',
          fill: '#dc2626', stroke: '#fca5a5', 'stroke-width': 0.7
        }));
        miniKnob.appendChild(el('line', {
          x1: 0, y1: -7.2, x2: 0, y2: -2,
          stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-linecap': 'round'
        }));
        g.appendChild(miniKnob);

        // Signal ID & short role on the right
        const tx = sig.btnPos.x + 11;
        g.appendChild(el('text', {
          x: tx, y: sig.btnPos.y - 1,
          fill: '#ffffff', 'font-size': 11.5, 'font-weight': 800,
          'font-family': 'var(--font-mono)', 'text-anchor': 'middle', 'pointer-events': 'none'
        }, sig.btnLabel));
        g.appendChild(el('text', {
          x: tx, y: sig.btnPos.y + 10.5,
          fill: '#b5cecb', 'font-size': 8.2, 'font-weight': 700,
          'text-anchor': 'middle', 'pointer-events': 'none'
        }, sig.shortRole));

        g.addEventListener('click', () => {
          if (this.handlers.onEntranceClick) this.handlers.onEntranceClick(sig.id);
        });
        g.addEventListener('mouseenter', () => {
          if (this.handlers.onEntranceHover) this.handlers.onEntranceHover(sig.id);
        });
        g.addEventListener('mouseleave', () => {
          if (this.handlers.onEntranceHover) this.handlers.onEntranceHover(null);
        });

        this.entranceBtnNodes[sig.id] = { g, miniKnob, kx, ky, dir: sig.dir };
        this.layers.buttons.appendChild(g);
      });

      // Exit buttons (終点ボタン: rectangular metallic-bezel illuminated buttons)
      Object.values(STATION.EXIT_BUTTONS).forEach((btn) => {
        const g = el('g', {
          class: 'nx-btn nx-exit',
          'data-exit': btn.id,
          role: 'button',
          tabindex: '0'
        });
        const bw = 74;
        const bh = 28;
        const bx = btn.x - bw / 2;
        const by = btn.y - bh / 2;

        // Outer metallic bezel
        g.appendChild(el('rect', {
          x: bx - 2, y: by - 2, width: bw + 4, height: bh + 4, rx: 5,
          fill: 'url(#metal-bezel)', stroke: '#101819', 'stroke-width': 1.2
        }));
        // Inner illuminated cap
        g.appendChild(el('rect', {
          class: 'btn-cap',
          x: bx, y: by, width: bw, height: bh, rx: 3,
          fill: '#1b2b30', stroke: '#88b5b0', 'stroke-width': 1.4
        }));
        g.appendChild(el('text', {
          x: btn.x, y: btn.y + 4,
          fill: '#eef7f6', 'font-size': 11.5, 'font-weight': 800,
          'text-anchor': 'middle', 'pointer-events': 'none'
        }, btn.label));

        g.addEventListener('click', () => {
          if (this.handlers.onExitClick) this.handlers.onExitClick(btn.id);
        });

        this.exitBtnNodes[btn.id] = g;
        this.layers.buttons.appendChild(g);
      });
    }

    render(sim, uiState) {
      const il = sim.interlocking;
      const now = performance.now();
      const activeFlashTrack = this.hasActiveFlash(now) ? this.flashTrackId : null;

      // Build compact change-detection keys once per frame
      const activeEntries = Object.values(il.activeRoutes);
      const activeRouteKey = activeEntries.map((ar) => {
        const r = ar.route;
        return `${r.id}:${il.isRouteReady(r.id) ? 1 : 0}:${ar.isCallingOn ? 1 : 0}:${Math.ceil(ar.approachLockRemaining || 0)}`;
      }).join('|');

      const occEntries = [];
      Object.values(STATION.TRACKS).forEach((track) => {
        if (il.isTrackOccupied(track.id)) {
          if (track.isThroat) {
            const trainIds = il.occupancy[track.id] || [];
            const tr = sim.trains.find((t) => trainIds.includes(t.id));
            const branch = tr ? (tr.viaTrack || tr.assignedTrack || '') : '';
            occEntries.push(`${track.id}:${branch}`);
          } else {
            occEntries.push(track.id);
          }
        }
      });
      const occKey = `${occEntries.join('|')}#F:${activeFlashTrack || ''}`;

      // 1. Update Turnouts (dirty-checked; unlit/dark indication during throw)
      Object.entries(this.turnoutNodes).forEach(([id, node]) => {
        const pos = il.turnouts[id] || 'N';
        const moving = il.getTurnoutMovingState(id);
        const stateKey = moving ? `M:${moving.from}` : pos;
        if (this.cache.turnouts[id] === stateKey) return;
        this.cache.turnouts[id] = stateKey;

        if (moving) {
          const prevEnd = moving.from === 'N' ? node.def.normalEnd : node.def.reverseEnd;
          node.blade.setAttribute('x2', prevEnd.x);
          node.blade.setAttribute('y2', prevEnd.y);
          node.blade.setAttribute('stroke', '#556e6c');
          node.label.textContent = `${id}-`;
          node.label.setAttribute('fill', '#7d9795');
          node.tagBg.setAttribute('stroke', '#4e6664');
        } else {
          const end = pos === 'N' ? node.def.normalEnd : node.def.reverseEnd;
          node.blade.setAttribute('x2', end.x);
          node.blade.setAttribute('y2', end.y);
          node.blade.setAttribute('stroke', pos === 'N' ? '#ffffff' : '#ffd166');
          node.label.textContent = `${id}${pos}`;
          node.label.setAttribute('fill', pos === 'N' ? '#e6f7f5' : '#fde047');
          node.tagBg.setAttribute('stroke', pos === 'N' ? '#6d8a87' : '#d97706');
        }
      });

      const waitingCoupleKey = uiState.callingOnMode
        ? sim.trains.filter((t) => t.waitingCouple && t.state === 'stopped').map((t) => t.assignedTrack || '').join(',')
        : '';

      // 2. Render Route Preview (only when preview inputs change)
      const previewSig = uiState.selectedSignal || uiState.hoverSignal;
      const previewKey = `${previewSig || ''}|${uiState.cancelMode ? 1 : 0}|${uiState.callingOnMode ? 1 : 0}|${waitingCoupleKey}|${activeRouteKey}|${occKey}`;
      if (previewKey !== this.cache.previewKey) {
        this.cache.previewKey = previewKey;
        this.layers.preview.innerHTML = '';
        if (previewSig && !uiState.cancelMode) {
          const candidates = STATION.getRoutesForSignal(previewSig);
          candidates.forEach((route) => {
            const callOpts = uiState.callingOnMode && sim.canCallingOnDest(route.destTrack)
              ? { callingOn: true, allowOccupiedDest: route.destTrack }
              : null;
            const check = il.checkRoute(route.id, callOpts);
            const pts = route.polyline.map((p) => p.join(',')).join(' ');
            this.layers.preview.appendChild(el('polyline', {
              points: pts,
              fill: 'none',
              stroke: check.ok ? (callOpts ? 'rgba(56, 189, 248, 0.85)' : 'rgba(253, 224, 71, 0.72)') : 'rgba(251, 146, 60, 0.45)',
              'stroke-width': 4.5,
              'stroke-dasharray': '7 6',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round'
            }));
          });
        }
      }

      // 3. Render Locked Routes (zero-blur translucent halo + crisp core polyline)
      if (activeRouteKey !== this.cache.lockedKey) {
        this.cache.lockedKey = activeRouteKey;
        this.layers.locked.innerHTML = '';
        const approachLockPills = [];
        activeEntries.forEach((ar) => {
          if (!il.isRouteReady(ar.route.id)) return;
          const pts = ar.route.polyline.map((p) => p.join(',')).join(' ');
          if (ar.approachLockRemaining > 0) {
            this.layers.locked.appendChild(el('polyline', {
              points: pts, fill: 'none', stroke: '#fbbf24', 'stroke-opacity': 0.24,
              'stroke-width': 11, 'stroke-linecap': 'butt', 'stroke-linejoin': 'round'
            }));
            this.layers.locked.appendChild(el('polyline', {
              points: pts, fill: 'none', stroke: '#fbbf24', 'stroke-width': 6.2,
              'stroke-dasharray': '10 6', 'stroke-linecap': 'butt', 'stroke-linejoin': 'round'
            }));
            const mid = ar.route.polyline[Math.floor(ar.route.polyline.length / 2)] || ar.route.polyline[0];
            approachLockPills.push({ x: mid[0], y: mid[1], sec: Math.ceil(ar.approachLockRemaining) });
          } else if (ar.isCallingOn) {
            this.layers.locked.appendChild(el('polyline', {
              points: pts, fill: 'none', stroke: '#67e8f9', 'stroke-opacity': 0.24,
              'stroke-width': 11, 'stroke-linecap': 'butt', 'stroke-linejoin': 'round'
            }));
            this.layers.locked.appendChild(el('polyline', {
              points: pts, fill: 'none', stroke: '#67e8f9', 'stroke-width': 6.4,
              'stroke-dasharray': '12 5', 'stroke-linecap': 'butt', 'stroke-linejoin': 'round'
            }));
          } else {
            this.layers.locked.appendChild(el('polyline', {
              points: pts, fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.22,
              'stroke-width': 11.5, 'stroke-linecap': 'butt', 'stroke-linejoin': 'round'
            }));
            this.layers.locked.appendChild(el('polyline', {
              points: pts, fill: 'none', stroke: '#ffffff', 'stroke-width': 6.8,
              'stroke-linecap': 'butt', 'stroke-linejoin': 'round'
            }));
          }
        });
        this.cachedApproachPills = approachLockPills;
      }

      // 4. Render Occupied Tracks (zero-blur translucent halo + crisp core red line)
      if (occKey !== this.cache.occKey) {
        this.cache.occKey = occKey;
        this.layers.occupied.innerHTML = '';
        const appendOccLine = (seg, color, isFlashing) => {
          this.layers.occupied.appendChild(el('line', {
            x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2,
            stroke: color, 'stroke-opacity': 0.26, 'stroke-width': 11, 'stroke-linecap': 'butt'
          }));
          this.layers.occupied.appendChild(el('line', {
            x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2,
            stroke: color, 'stroke-width': 7.5, 'stroke-linecap': 'butt',
            class: isFlashing ? 'track-flash-error' : ''
          }));
        };
        Object.values(STATION.TRACKS).forEach((track) => {
          const isOcc = il.isTrackOccupied(track.id);
          const isFlashing = activeFlashTrack === track.id;
          if (!isOcc && !isFlashing) return;
          const color = isFlashing && !isOcc ? '#fde047' : '#ff2b2b';

          if (track.isThroat) {
            const trainIds = il.occupancy[track.id] || [];
            const tr = sim.trains.find((t) => trainIds.includes(t.id));
            const targetBranch = tr ? (tr.viaTrack || tr.assignedTrack || null) : null;
            track.segments.forEach((seg) => {
              if (isFlashing || !targetBranch || STATION.branchMatches(targetBranch, seg.branch)) {
                appendOccLine(seg, color, isFlashing);
              }
            });
          } else {
            track.segments.forEach((seg) => appendOccLine(seg, color, isFlashing));
          }
        });
      }

      // 5. Update Signal Aspects (dirty-checked, zero-blur crisp stroke glow)
      const setLens = (lens, fill, lit) => {
        lens.setAttribute('fill', fill);
        if (lit) {
          lens.setAttribute('stroke', fill);
          lens.setAttribute('stroke-width', 1.8);
          lens.setAttribute('stroke-opacity', 0.45);
        } else {
          lens.removeAttribute('stroke');
          lens.removeAttribute('stroke-width');
          lens.removeAttribute('stroke-opacity');
        }
      };

      Object.entries(this.signalNodes).forEach(([sigId, node]) => {
        const aspect = il.signals[sigId] || 'R';
        const isSelected = uiState.selectedSignal === sigId || uiState.hoverSignal === sigId;
        const sigKey = `${aspect}|${isSelected ? 1 : 0}`;
        if (this.cache.signals[sigId] === sigKey) return;
        this.cache.signals[sigId] = sigKey;

        if (node.isShunt) {
          if (aspect === 'W' || aspect === 'C') {
            setLens(node.redLens, '#2a1616', false);
            setLens(node.whiteLens, aspect === 'C' ? '#67e8f9' : '#ffffff', true);
          } else {
            setLens(node.redLens, '#ff2a2a', true);
            setLens(node.whiteLens, '#23272e', false);
          }
          const accent = isSelected ? '#fef08a' : aspect === 'C' ? '#67e8f9' : aspect === 'W' ? '#ffffff' : '#a78bfa';
          node.box.setAttribute('stroke', accent);
          node.box.setAttribute('stroke-width', isSelected ? 2.4 : 1.5);
          node.leader.setAttribute('stroke', isSelected ? '#fef08a' : aspect === 'C' ? '#67e8f9' : aspect === 'W' ? '#f8fafc' : 'rgba(196, 181, 253, 0.55)');
          node.plate.setAttribute('stroke', accent);
          node.sigLabel.setAttribute('fill', isSelected ? '#fef08a' : aspect === 'C' ? '#a5f3fc' : aspect === 'W' ? '#ffffff' : '#e9d5ff');
        } else {
          setLens(node.redLens, '#2a1616', false);
          setLens(node.yellowLens, '#2b2410', false);
          setLens(node.greenLens, '#14261c', false);

          if (aspect === 'G') {
            setLens(node.greenLens, '#14e865', true);
          } else if (aspect === 'Y') {
            setLens(node.yellowLens, '#ffbe0b', true);
          } else if (aspect === 'W') {
            setLens(node.yellowLens, '#ffffff', true);
          } else if (aspect === 'C') {
            setLens(node.redLens, '#ff2a2a', true);
            setLens(node.yellowLens, '#67e8f9', true);
          } else {
            setLens(node.redLens, '#ff2a2a', true);
          }

          const accent = isSelected ? '#fef08a' : aspect === 'W' ? '#ffffff' : aspect === 'C' ? '#67e8f9' : aspect === 'G' ? '#4ade80' : aspect === 'Y' ? '#fbbf24' : '#c5dad8';
          node.box.setAttribute('stroke', accent);
          node.box.setAttribute('stroke-width', isSelected ? 2.4 : 1.5);
          node.leader.setAttribute('stroke', isSelected ? '#fef08a' : aspect === 'W' ? '#f8fafc' : aspect === 'C' ? '#67e8f9' : aspect === 'G' ? '#4ade80' : aspect === 'Y' ? '#fbbf24' : 'rgba(220, 238, 236, 0.55)');
          node.plate.setAttribute('stroke', isSelected ? '#fef08a' : aspect === 'W' ? '#ffffff' : aspect === 'C' ? '#67e8f9' : aspect === 'G' ? '#4ade80' : aspect === 'Y' ? '#fbbf24' : '#9db6b3');
          node.sigLabel.setAttribute('fill', isSelected ? '#fef08a' : aspect === 'W' ? '#ffffff' : aspect === 'C' ? '#a5f3fc' : aspect === 'G' ? '#86efac' : aspect === 'Y' ? '#fde047' : '#f1f7f6');
        }
      });

      // 6. Update Entrance & Exit Button States (dirty-checked)
      const btnKey = `${uiState.selectedSignal || ''}|${uiState.cancelMode ? 1 : 0}|${uiState.callingOnMode ? 1 : 0}|${waitingCoupleKey}|${activeRouteKey}|${occKey}`;
      if (btnKey !== this.cache.btnKey) {
        this.cache.btnKey = btnKey;
        const activeSignalIds = new Set(activeEntries.map((ar) => ar.route.signal));

        Object.entries(this.entranceBtnNodes).forEach(([sigId, item]) => {
          const g = item.g;
          g.classList.remove('selected', 'active-route', 'cancel-target', 'dimmed');
          const isActive = activeSignalIds.has(sigId);
          const isSelected = uiState.selectedSignal === sigId;

          if (uiState.cancelMode) {
            if (isActive) g.classList.add('cancel-target');
            else g.classList.add('dimmed');
          } else {
            if (isSelected) g.classList.add('selected');
            else if (isActive) g.classList.add('active-route');
          }

          const angle = (isSelected || isActive) ? (item.dir === 'R' ? 45 : -45) : 0;
          item.miniKnob.setAttribute('transform', `translate(${item.kx}, ${item.ky}) rotate(${angle})`);
        });

        const validExits = new Map();
        if (uiState.selectedSignal && !uiState.cancelMode) {
          STATION.getRoutesForSignal(uiState.selectedSignal).forEach((route) => {
            const callOpts = uiState.callingOnMode && sim.canCallingOnDest(route.destTrack)
              ? { callingOn: true, allowOccupiedDest: route.destTrack }
              : null;
            const check = il.checkRoute(route.id, callOpts);
            validExits.set(route.exitBtn, check);
          });
        }

        Object.entries(this.exitBtnNodes).forEach(([exitId, g]) => {
          g.classList.remove('exit-blink', 'exit-blink-locked', 'dimmed');
          if (uiState.cancelMode) {
            g.classList.add('dimmed');
          } else if (uiState.selectedSignal) {
            if (validExits.has(exitId)) {
              const check = validExits.get(exitId);
              g.classList.add(check.ok ? 'exit-blink' : 'exit-blink-locked');
            } else {
              g.classList.add('dimmed');
            }
          }
        });
      }

      // 7. Render Trains (reused SVG nodes with diff updates)
      const boxW = 80;
      const boxH = 22;
      const seenTrainIds = new Set();

      sim.trains.forEach((tr) => {
        if (tr.state === 'scheduled' || tr.state === 'completed') return;
        seenTrainIds.add(tr.id);

        const x = Math.round(tr.x * 2) / 2;
        const y = Math.round(tr.y * 2) / 2;
        const ledColor =
          tr.typeClass === 'express' ? '#ff6b6b' :
          tr.typeClass === 'freight' ? '#ffb703' :
          tr.typeClass === 'rapid' ? '#4ade80' : '#ffd166';
        const frameStroke =
          tr.state === 'held_home' ? '#ff3b3b' :
          tr.state === 'ready_depart' ? '#fde047' : '#b7cecc';
        const arrow = tr.dir === 'R' ? '▶' : '◀';
        const label = tr.dir === 'R' ? `${tr.id} ${arrow}` : `${arrow} ${tr.id}`;

        const curLeg = sim.getCurrentLeg(tr);
        let badge = null;
        let badgeColor = '#fde047';
        if (tr.state === 'reversing') {
          badge = 'エンド交換';
          badgeColor = '#38bdf8';
        } else if (tr.state === 'approaching' && tr.stickStopTimer > 0 && tr.stickStationName) {
          badge = `${tr.stickStationName}停車`;
          badgeColor = '#38bdf8';
        } else if (tr.state === 'held_home') {
          badge = curLeg.isShuntReverse ? '入換待' : '場内停止';
          badgeColor = curLeg.isShuntReverse ? '#38bdf8' : '#ff5252';
        } else if (tr.state === 'approaching' && !curLeg.isShuntReverse && curLeg.homeSignal && tr.progress >= 0.35 && il.signals[curLeg.homeSignal] === 'R') {
          badge = `${curLeg.homeSignal}未開通`;
          badgeColor = '#fb923c';
        } else if (tr.state === 'ready_depart') {
          badge = curLeg.expectedNextBlock === 'HD1' ? '入換待' : '発車待ち';
          badgeColor = '#fde047';
        } else if (tr.state === 'stopped' && tr.waitingCouple) {
          badge = '連結待ち';
          badgeColor = '#38bdf8';
        } else if (tr.state === 'entering_track' && tr.isCallingOnEntry) {
          badge = '誘導連結';
          badgeColor = '#67e8f9';
        } else if (tr.state === 'stopped') {
          const targetDep = typeof curLeg.effectiveDepTime === 'number' ? curLeg.effectiveDepTime : curLeg.depTime;
          const rem = Math.max(0, Math.ceil(targetDep - sim.simTime));
          const prefix = curLeg.startParked ? '出庫 ' : (tr.turnbackActive ? '折返 ' : '発 ');
          badge = `${prefix}${TIMETABLE.formatWait(rem)}`;
          badgeColor = (tr.turnbackActive && curLeg.turnbackPropagatedDelay > 0) ? '#fb923c' : '#8ce6de';
        } else if (curLeg.isPass) {
          badge = '通過';
          badgeColor = '#ff8585';
        }

        let rec = this.trainNodes[tr.id];
        if (!rec) {
          const g = el('g', { transform: `translate(${x}, ${y})` });
          const bezel = el('rect', {
            x: -boxW / 2 - 1.5, y: -boxH / 2 - 1.5, width: boxW + 3, height: boxH + 3, rx: 3,
            fill: '#101516', stroke: frameStroke, 'stroke-width': 2
          });
          const screen = el('rect', {
            x: -boxW / 2, y: -boxH / 2, width: boxW, height: boxH, rx: 2,
            fill: '#080c0d'
          });
          const text = el('text', {
            x: 0, y: 4.5,
            fill: ledColor, 'font-size': 11.5, 'font-weight': 800,
            'font-family': 'var(--font-mono)', 'text-anchor': 'middle'
          }, label);
          const badgeRect = el('rect', {
            x: -30, y: 13, width: 60, height: 14, rx: 2,
            fill: '#0b1012', stroke: badgeColor, 'stroke-width': 1.1
          });
          const badgeText = el('text', {
            x: 0, y: 23,
            fill: badgeColor, 'font-size': 9.5, 'font-weight': 800,
            'text-anchor': 'middle'
          }, badge || '');
          const hidden = badge ? '' : 'none';
          if (hidden) {
            badgeRect.setAttribute('display', 'none');
            badgeText.setAttribute('display', 'none');
          }
          g.appendChild(bezel);
          g.appendChild(screen);
          g.appendChild(text);
          g.appendChild(badgeRect);
          g.appendChild(badgeText);

          if (this.approachPillGroup && this.approachPillGroup.parentNode === this.layers.trains) {
            this.layers.trains.insertBefore(g, this.approachPillGroup);
          } else {
            this.layers.trains.appendChild(g);
          }

          rec = { g, bezel, text, badgeRect, badgeText, x, y, frameStroke, ledColor, label, badge, badgeColor };
          this.trainNodes[tr.id] = rec;
          return;
        }

        if (rec.x !== x || rec.y !== y) {
          rec.g.setAttribute('transform', `translate(${x}, ${y})`);
          rec.x = x;
          rec.y = y;
        }
        if (rec.frameStroke !== frameStroke) {
          rec.bezel.setAttribute('stroke', frameStroke);
          rec.frameStroke = frameStroke;
        }
        if (rec.ledColor !== ledColor) {
          rec.text.setAttribute('fill', ledColor);
          rec.ledColor = ledColor;
        }
        if (rec.label !== label) {
          rec.text.textContent = label;
          rec.label = label;
        }
        if (rec.badge !== badge || rec.badgeColor !== badgeColor) {
          if (badge) {
            if (!rec.badge) {
              rec.badgeRect.removeAttribute('display');
              rec.badgeText.removeAttribute('display');
            }
            if (rec.badgeColor !== badgeColor) {
              rec.badgeRect.setAttribute('stroke', badgeColor);
              rec.badgeText.setAttribute('fill', badgeColor);
              rec.badgeColor = badgeColor;
            }
            if (rec.badge !== badge) {
              rec.badgeText.textContent = badge;
            }
          } else if (rec.badge) {
            rec.badgeRect.setAttribute('display', 'none');
            rec.badgeText.setAttribute('display', 'none');
          }
          rec.badge = badge;
        }
      });

      Object.keys(this.trainNodes).forEach((tid) => {
        if (!seenTrainIds.has(tid)) {
          const rec = this.trainNodes[tid];
          if (rec && rec.g && rec.g.parentNode) rec.g.parentNode.removeChild(rec.g);
          delete this.trainNodes[tid];
        }
      });

      // Render Approach-Locking countdown pills in dedicated group (only when changed)
      const pills = this.cachedApproachPills || [];
      const pillsKey = pills.map((p) => `${p.x},${p.y}:${p.sec}`).join('|');
      if (pillsKey !== this.cache.approachPillsKey) {
        this.cache.approachPillsKey = pillsKey;
        if (!this.approachPillGroup || this.approachPillGroup.parentNode !== this.layers.trains) {
          this.approachPillGroup = el('g', { 'data-role': 'approach-pills' });
          this.layers.trains.appendChild(this.approachPillGroup);
        }
        this.approachPillGroup.innerHTML = '';
        pills.forEach((pill) => {
          const pillG = el('g');
          pillG.appendChild(el('rect', {
            x: pill.x - 46, y: pill.y + 8, width: 92, height: 17, rx: 3,
            fill: '#451a03', stroke: '#fbbf24', 'stroke-width': 1.2
          }));
          pillG.appendChild(el('text', {
            x: pill.x, y: pill.y + 19.5,
            fill: '#fef08a', 'font-size': 9.5, 'font-weight': 800,
            'font-family': 'var(--font-mono)', 'text-anchor': 'middle'
          }, `⏱接近鎖錠 ${pill.sec}s`));
          this.approachPillGroup.appendChild(pillG);
        });
      }
    }
  }

  return PanelRenderer;
})();
