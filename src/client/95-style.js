const STYLE = `
.fic-root{height:100%;min-height:0;display:flex;flex-direction:column;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.65;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;overflow:hidden}
.fic-root *{box-sizing:border-box}
.fic-root button{font-family:inherit}
.fic-serif{font-family:"Songti SC","Noto Serif SC","Source Han Serif SC","STSong",serif}
.fic-num{font-variant-numeric:tabular-nums}

/* ── 顶栏 ───────────────────────────────────────────── */
.fic-top{flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 18px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.fic-mark{width:30px;height:30px;flex:0 0 30px;display:grid;place-items:center;border:1px solid var(--dsw-alias-brand-primary);border-radius:4px;color:var(--dsw-alias-brand-primary);font-size:16px;line-height:1}
.fic-top-text{min-width:0}
.fic-top-title{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34vw}
.fic-top-sub{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.fic-top-spacer{flex:1}
.fic-top-actions{display:flex;gap:2px;align-items:center}
.fic-save{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--dsw-alias-label-tertiary);margin-right:6px}
.fic-save-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-success-primary);display:inline-block}
.fic-save-dot.is-busy{background:var(--dsw-alias-brand-primary);animation:fic-pulse 1.1s ease-in-out infinite}
@keyframes fic-pulse{0%,100%{opacity:1}50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.fic-save-dot.is-busy{animation:none}}

.fic-error{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 18px;font-size:12px;color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-bg-layer-1);border-bottom:1px solid var(--dsw-alias-border-l1)}
.fic-error-text{color:var(--dsw-alias-state-error-primary);font-size:12.5px}

/* ── 骨架 ───────────────────────────────────────────── */
.fic-body{flex:1;display:flex;min-height:0}
.fic-rail{flex:0 0 208px;width:208px;display:flex;flex-direction:column;gap:1px;padding:12px 10px;border-right:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.fic-nav-item{display:flex;align-items:center;gap:10px;width:100%;padding:7px 10px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12.5px;cursor:pointer;text-align:left;transition:background .12s ease,color .12s ease}
.fic-nav-item:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.fic-nav-item.is-active{background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);box-shadow:inset 2px 0 0 var(--dsw-alias-brand-primary)}
.fic-nav-icon{display:inline-flex;color:currentColor;opacity:.85}
.fic-nav-count{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.fic-rail-foot{margin-top:auto;padding:12px 10px 2px;border-top:1px solid var(--dsw-alias-border-l1)}
.fic-dir{margin:0 0 4px;font-size:10.5px;color:var(--dsw-alias-label-dimmed);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;direction:rtl;text-align:left}
.fic-hint{margin:0;font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.fic-main{flex:1;min-width:0;min-height:0;display:flex;overflow:hidden}

/* ── 页面 ───────────────────────────────────────────── */
.fic-page{flex:1;min-width:0;overflow:auto;padding:26px 30px 110px}
.fic-page > *{max-width:1060px;width:100%;margin-left:auto;margin-right:auto}
.fic-page-narrow > *{max-width:840px}
.fic-hero{display:flex;justify-content:space-between;align-items:flex-start;gap:28px;padding:2px 0 18px;border-bottom:1px solid var(--dsw-alias-border-l1);margin-bottom:24px}
.fic-hero-compact{padding-bottom:14px;margin-bottom:22px}
.fic-hero-main{min-width:0;flex:1}
.fic-hero-title{font-size:30px;line-height:1.3;font-weight:600;margin:4px 0 8px;letter-spacing:.005em}
.fic-hero-sub{max-width:64ch;margin:0;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:1.8}
.fic-eyebrow{font-size:10.5px;letter-spacing:.16em;color:var(--dsw-alias-label-tertiary)}
.fic-hero-side{display:flex;gap:26px;padding-top:22px;flex:0 0 auto}
.fic-kv{display:flex;flex-direction:column;gap:2px}
.fic-kv span{font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.fic-kv b{font-size:15px;font-weight:600}
.fic-muted{color:var(--dsw-alias-label-tertiary);font-size:12.5px;margin:0}
.fic-faint{color:var(--dsw-alias-label-dimmed)}
.fic-pad{padding:10px 4px}
.fic-link{border:0;background:none;color:var(--dsw-alias-link);font-size:12px;cursor:pointer;padding:2px 0}
.fic-link:hover{text-decoration:underline}
.fic-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:34px 20px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px;color:var(--dsw-alias-label-tertiary);font-size:12.5px;text-align:center}
.fic-empty p{margin:0}
.fic-loading{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--dsw-alias-label-tertiary)}
.fic-loading p{margin:0;font-size:14px}
.fic-loading-actions{display:flex;gap:8px;margin-top:4px}

/* ── 总览 ───────────────────────────────────────────── */
.fic-meter{margin-bottom:22px}
.fic-meter-labels{display:flex;justify-content:space-between;font-size:11px;color:var(--dsw-alias-label-tertiary);margin-bottom:7px}
.fic-meter-track{height:6px;border-radius:3px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
.fic-meter-fill{height:100%;background:var(--dsw-alias-brand-primary);border-radius:3px;transition:width .3s ease}
.fic-meter-ticks{display:flex;justify-content:space-between;margin-top:5px}
.fic-meter-ticks i{width:1px;height:4px;background:var(--dsw-alias-border-l2)}
.fic-stats{display:grid;grid-template-columns:repeat(6,1fr);border-top:1px solid var(--dsw-alias-border-l1);border-bottom:1px solid var(--dsw-alias-border-l1);margin-bottom:28px}
.fic-stat{display:flex;flex-direction:column;gap:2px;padding:14px 16px 13px;border-right:1px solid var(--dsw-alias-border-l1)}
.fic-stat:first-child{padding-left:0}
.fic-stat:last-child{border-right:0}
.fic-stat-value{font-size:23px;font-weight:600;line-height:1.25}
.fic-stat-label{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.fic-stat.is-warn .fic-stat-value{color:var(--dsw-alias-state-warn-primary)}
.fic-columns{display:grid;grid-template-columns:1fr 1fr;gap:34px;margin-bottom:28px}
.fic-column-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px}
.fic-section-title{font-size:12.5px;font-weight:600;margin:0;display:flex;align-items:baseline;gap:8px}
.fic-count{font-size:11px;color:var(--dsw-alias-label-tertiary);font-weight:400}
.fic-column-body{display:flex;flex-direction:column}
.fic-line-row{display:flex;align-items:baseline;gap:10px;width:100%;padding:7px 2px;border:0;border-bottom:1px solid var(--dsw-alias-border-l1);background:none;color:inherit;font:inherit;font-size:12.5px;cursor:pointer;text-align:left}
.fic-line-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.fic-line-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fic-line-meta{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.fic-line-words{font-size:11px;color:var(--dsw-alias-label-tertiary);width:52px;text-align:right}
.fic-line-index{font-size:11px;color:var(--dsw-alias-label-dimmed);width:20px}
.fic-checks{border-top:1px solid var(--dsw-alias-border-l1);padding-top:18px}
.fic-checks-head{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:10px}
.fic-check-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.fic-check{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:7px;background:transparent;color:inherit;font:inherit;cursor:pointer;text-align:left}
.fic-check:hover{background:var(--dsw-alias-interactive-bg-hover)}
.fic-check-label{font-size:12px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.fic-start{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.fic-start-card{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:18px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px}
.fic-start-step{font-size:12px;color:var(--dsw-alias-brand-primary);letter-spacing:.1em}
.fic-start-card h3{margin:0;font-size:16px;font-weight:600}
.fic-start-card p{margin:0;font-size:12.5px;color:var(--dsw-alias-label-secondary);line-height:1.8;flex:1}

/* ── 列表 / 详情 ────────────────────────────────────── */
.fic-split{flex:1;min-width:0;min-height:0;display:grid;grid-template-columns:var(--fic-list-w) minmax(0,1fr)}
.fic-split-list{min-height:0;overflow:auto;border-right:1px solid var(--dsw-alias-border-l1);padding:12px 10px 72px}
.fic-split-detail{min-height:0;overflow:auto}
.fic-list-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 4px 10px}
.fic-list-head-col{flex-direction:column;align-items:stretch;gap:8px}
.fic-list-head-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.fic-list-title{font-size:11px;letter-spacing:.12em;color:var(--dsw-alias-label-tertiary);display:flex;align-items:baseline;gap:8px}
.fic-search{display:flex;align-items:center;gap:6px;padding:4px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary)}
.fic-search{transition:border-color .12s ease}
.fic-search:focus-within{border-color:var(--dsw-alias-brand-primary)}
.fic-search-input{flex:1;min-width:0;border:0;background:none;outline:none;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;padding:2px 0}
.fic-outline-list{display:flex;flex-direction:column;gap:10px}
.fic-volume-block{display:flex;flex-direction:column}
.fic-volume-row{display:flex;align-items:center;gap:8px;width:100%;padding:6px 6px;border:0;border-radius:6px;background:none;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer;text-align:left}
.fic-volume-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.fic-volume-row.is-active{background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary)}
.fic-volume-row.is-ghost{cursor:default}
.fic-volume-index{font-size:10px;color:var(--dsw-alias-label-dimmed);flex:0 0 auto;letter-spacing:.06em}
.fic-volume-title{flex:1;min-width:0;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fic-volume-count{font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.fic-chapter-row{display:flex;align-items:center;gap:8px;width:100%;padding:5px 6px 5px 14px;border:0;border-left:1px solid var(--dsw-alias-border-l1);background:none;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;text-align:left}
.fic-chapter-row:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.fic-chapter-row.is-active{background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary)}
.fic-chapter-index{font-size:10.5px;color:var(--dsw-alias-label-dimmed);width:20px;flex:0 0 auto}
.fic-chapter-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fic-chapter-status{flex:0 0 auto;font-size:10.5px}
.fic-chapter-words{font-size:10.5px;color:var(--dsw-alias-label-tertiary);width:46px;text-align:right;flex:0 0 auto}
.fic-add-inline{align-self:flex-start;margin:2px 0 2px 14px;padding:3px 6px;border:0;border-radius:5px;background:none;color:var(--dsw-alias-label-dimmed);font:inherit;font-size:11px;cursor:pointer}
.fic-add-inline:hover{color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-interactive-bg-hover)}
.fic-chapter-list{display:flex;flex-direction:column;border-top:1px solid var(--dsw-alias-border-l1)}

.fic-simple-list{display:flex;flex-direction:column;gap:1px}
.fic-item{display:flex;align-items:center;gap:8px;width:100%;padding:7px 9px;border:0;border-radius:7px;background:none;color:inherit;font:inherit;cursor:pointer;text-align:left}
.fic-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
.fic-item.is-active{background:var(--dsw-alias-card-fill)}
.fic-item-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.fic-item-title{font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fic-item-sub{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fic-item-dot{width:2px;height:2px;border-radius:50%;background:var(--dsw-alias-label-dimmed);display:inline-block;margin:0 2px}
.fic-item-meta{font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}

.fic-detail{min-height:100%}
.fic-detail-pad{padding:22px 28px 120px}
.fic-detail-empty{height:100%;display:grid;place-items:center;padding:40px;text-align:center;color:var(--dsw-alias-label-tertiary)}
.fic-empty-line{font-size:16px;line-height:1.8;margin:0 0 16px;color:var(--dsw-alias-label-secondary)}
.fic-detail-head{display:flex;align-items:flex-start;gap:16px;padding-bottom:14px;border-bottom:1px solid var(--dsw-alias-border-l1);margin-bottom:18px}
.fic-detail-head-main{flex:1;min-width:0}
.fic-detail-actions{display:flex;gap:2px;flex:0 0 auto}
.fic-title-input{width:100%;border:0;border-bottom:1px solid transparent;background:none;outline:none;color:var(--dsw-alias-label-primary);font-family:"Songti SC","Noto Serif SC",serif;font-size:24px;font-weight:600;line-height:1.35;padding:2px 0;margin:2px 0 4px}
.fic-title-input:hover{border-bottom-color:var(--dsw-alias-border-l2)}
.fic-title-input:focus{border-bottom-color:var(--dsw-alias-brand-primary)}
.fic-title{font-size:24px;font-weight:600;margin:2px 0 4px;font-family:"Songti SC","Noto Serif SC",serif}
.fic-detail-sub{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}
.fic-detail-sub-row{display:flex;flex-wrap:wrap;align-items:center;gap:14px}
.fic-subsection{margin:6px 0 4px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l1)}
.fic-subsection-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
.fic-subsection-head h4{margin:0;font-size:12px;font-weight:600}

/* ── 表单 ───────────────────────────────────────────── */
.fic-form{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 16px;margin-top:4px}
.fic-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.fic-field.is-wide,.fic-form-wide{grid-column:1/-1}
.fic-field-label{display:flex;align-items:baseline;gap:8px;font-size:11px;color:var(--dsw-alias-label-tertiary);letter-spacing:.02em}
.fic-field-hint{font-size:10.5px;color:var(--dsw-alias-label-dimmed);letter-spacing:0;font-weight:400}
.fic-input,.fic-area,.fic-select{width:100%;font:inherit;font-size:12.5px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:6px 9px;outline:none;transition:border-color .12s ease}
.fic-input:hover,.fic-area:hover,.fic-select:hover{border-color:var(--dsw-alias-border-l3)}
.fic-input:focus,.fic-area:focus,.fic-select:focus{border-color:var(--dsw-alias-brand-primary)}
.fic-input::placeholder,.fic-area::placeholder{color:var(--dsw-alias-label-dimmed)}
.fic-area{line-height:1.75;resize:vertical;min-height:34px}
.fic-input.is-serif{font-family:"Songti SC","Noto Serif SC",serif;font-size:14px}
.fic-area.is-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
.fic-select{appearance:none;background-image:none;cursor:pointer}

.fic-combo{position:relative;display:flex;align-items:center;min-width:0}
.fic-combo-input{padding-right:28px}
.fic-combo-toggle{position:absolute;right:3px;top:50%;transform:translateY(-50%);width:22px;height:22px;display:grid;place-items:center;border:0;border-radius:4px;background:none;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.fic-combo-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.fic-combo-menu{position:absolute;z-index:40;top:calc(100% + 4px);left:0;right:0;max-height:232px;overflow:auto;padding:4px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-layer-2)}
.fic-combo-option{display:block;width:100%;text-align:left;padding:5px 9px;border:0;border-radius:5px;background:none;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}
.fic-combo-option:hover,.fic-combo-option.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.fic-combo-option.is-selected{color:var(--dsw-alias-brand-primary)}
.fic-combo-empty,.fic-combo-custom{padding:6px 9px;font-size:11px;color:var(--dsw-alias-label-tertiary);line-height:1.6}
.fic-combo-custom{border-top:1px solid var(--dsw-alias-border-l1);margin-top:4px}


.fic-relations{display:flex;flex-direction:column;gap:6px}
.fic-relation-row{display:grid;grid-template-columns:1.1fr .7fr 1.3fr 24px;gap:6px;align-items:center}
.fic-relation-row .fic-select,.fic-relation-row .fic-input{padding:5px 8px;font-size:12px}
.fic-incoming{margin-top:12px;padding-top:10px;border-top:1px dashed var(--dsw-alias-border-l2)}
.fic-incoming-title{font-size:10.5px;color:var(--dsw-alias-label-tertiary);margin-bottom:4px}
.fic-incoming-row{display:flex;gap:10px;font-size:11.5px;padding:2px 0}

.fic-picker{display:flex;flex-wrap:wrap;gap:6px}
.fic-pick{display:inline-flex;align-items:baseline;gap:6px;padding:4px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:none;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}
.fic-pick:hover{border-color:var(--dsw-alias-border-l3)}
.fic-pick.is-on{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1)}
.fic-pick-role{font-size:10px;color:var(--dsw-alias-label-dimmed)}

.fic-filter-row{display:flex;flex-wrap:wrap;gap:4px}
.fic-filter{border:0;border-radius:999px;padding:3px 9px;background:none;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11px;cursor:pointer}
.fic-filter:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.fic-filter.is-active{background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary)}

.fic-thread-row{display:grid;grid-template-columns:1fr auto;grid-template-areas:"title status" "where status";gap:1px 10px;width:100%;padding:8px 9px;border:0;border-radius:7px;background:none;color:inherit;font:inherit;cursor:pointer;text-align:left}
.fic-thread-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.fic-thread-row.is-active{background:var(--dsw-alias-card-fill)}
.fic-thread-title{grid-area:title;font-size:12.5px}
.fic-thread-where{grid-area:where;font-size:10.5px}
.fic-thread-row .fic-status{grid-area:status;align-self:center}

/* ── 设定表格 ───────────────────────────────────────── */
.fic-table{border-top:1px solid var(--dsw-alias-border-l1);border-bottom:1px solid var(--dsw-alias-border-l1)}
.fic-table-head,.fic-table-row{display:grid;grid-template-columns:48px 1.1fr 1.5fr 1.5fr 82px;gap:8px;align-items:center}
.fic-table-head{padding:7px 0;font-size:10.5px;color:var(--dsw-alias-label-tertiary);border-bottom:1px solid var(--dsw-alias-border-l1)}
.fic-table-row{padding:3px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}
.fic-table-row:last-child{border-bottom:0}
.fic-cell-input{width:100%;border:0;border-bottom:1px solid transparent;background:none;font:inherit;font-size:12.5px;color:var(--dsw-alias-label-primary);padding:5px 2px;outline:none}
.fic-cell-input:hover{border-bottom-color:var(--dsw-alias-border-l2)}
.fic-cell-input:focus{border-bottom-color:var(--dsw-alias-brand-primary)}
.fic-cell-strong{font-weight:600}
.fic-cell-input.fic-rank{width:38px;text-align:center;color:var(--dsw-alias-label-tertiary)}
.fic-cell-actions{display:flex;gap:1px;justify-content:flex-end}

.fic-rule-list{display:flex;flex-direction:column;gap:10px}
.fic-rule{border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:10px 12px;background:var(--dsw-alias-bg-layer-1)}
.fic-rule-head{display:flex;align-items:center;gap:8px;margin-bottom:4px}
.fic-rule-title{flex:1;border:0;background:none;outline:none;font:inherit;font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary);padding:2px 0}
.fic-rule .fic-area{border:0;background:none;padding:2px 0;font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.fic-rule .fic-area:hover,.fic-rule .fic-area:focus{border:0}

.fic-timeline{display:flex;flex-direction:column;gap:4px}
.fic-timeline-row{display:grid;grid-template-columns:160px 1fr 24px;gap:8px;align-items:center;padding:3px 0;border-bottom:1px solid var(--dsw-alias-border-l1)}
.fic-timeline-row .fic-input{background:none;border-color:transparent;padding:5px 2px}
.fic-timeline-row .fic-input:hover{border-color:var(--dsw-alias-border-l2)}

/* ── 正文 ───────────────────────────────────────────── */
.fic-write{display:flex;flex-direction:column;container-type:inline-size}
.fic-write-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding-bottom:14px;border-bottom:1px solid var(--dsw-alias-border-l1);margin-bottom:14px}
.fic-write-title{flex:1;min-width:0}
.fic-write-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}
.fic-write-main{min-width:0;display:flex;flex-direction:column}
.fic-write-aside{order:-1;display:flex;flex-direction:column;gap:10px;min-width:0}
.fic-manuscript-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:7px}
.fic-manuscript-label{font-size:10.5px;letter-spacing:.14em;color:var(--dsw-alias-label-tertiary)}
.fic-manuscript-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.fic-ai-note{border:1px dashed var(--dsw-alias-border-l2);border-radius:7px;padding:10px 12px;font-size:11.5px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base)}
.fic-ai-note h4{margin:0 0 4px;font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.fic-ai-note p{margin:0;line-height:1.75}
.fic-ai-note ol{margin:7px 0 0;padding-left:16px;color:var(--dsw-alias-label-tertiary);line-height:1.8}
.fic-write-aside .fic-context{margin-bottom:0}
@container (min-width:840px){.fic-write-grid{grid-template-columns:minmax(0,1fr) 300px}.fic-write-aside{order:0}}
.fic-write-title .fic-title-input{font-size:22px}
.fic-write-actions{display:flex;align-items:center;gap:8px;flex:0 0 auto}
.fic-write-actions .fic-select{width:auto;min-width:96px;padding:5px 9px;font-size:12px}
.fic-context{border:1px solid var(--dsw-alias-border-l1);border-left:2px solid var(--dsw-alias-border-l3);border-radius:0 7px 7px 0;background:var(--dsw-alias-bg-layer-1);padding:10px 14px;margin-bottom:14px;display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.fic-context p{margin:0;line-height:1.75}
.fic-context b{font-size:10.5px;font-weight:500;color:var(--dsw-alias-label-tertiary);letter-spacing:.08em;margin-right:6px}
.fic-context.is-empty{flex-direction:row;align-items:center;gap:10px;padding:9px 14px;color:var(--dsw-alias-label-tertiary);font-size:11.5px}
.fic-manuscript{width:100%;min-height:460px;flex:1;font-family:"Songti SC","Noto Serif SC","Source Han Serif SC",serif;font-size:15px;line-height:2.05;padding:18px 22px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);resize:vertical;outline:none;transition:border-color .12s ease}
.fic-manuscript:hover{border-color:var(--dsw-alias-border-l3)}
.fic-manuscript:focus{border-color:var(--dsw-alias-brand-primary)}
.fic-manuscript::placeholder{color:var(--dsw-alias-label-dimmed)}
.fic-write-loading{padding:48px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:12.5px;border:1px dashed var(--dsw-alias-border-l2);border-radius:8px}
.fic-write-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 20px;margin-top:10px;font-size:11px;color:var(--dsw-alias-label-tertiary)}

/* ── 方法长文 ───────────────────────────────────────── */
.fic-prose{font-size:14px;line-height:1.95;color:var(--dsw-alias-label-secondary)}
.fic-step{padding:22px 0;border-top:1px solid var(--dsw-alias-border-l1)}
.fic-step:first-child{border-top:0;padding-top:6px}
.fic-step-head{display:flex;align-items:baseline;gap:14px;margin-bottom:8px}
.fic-step-n{font-size:12px;color:var(--dsw-alias-brand-primary);letter-spacing:.1em}
.fic-step-head h2{margin:0;font-size:19px;font-weight:600;color:var(--dsw-alias-label-primary);letter-spacing:.01em}
.fic-step-body > * + *{margin-top:10px}
.fic-step-body p{margin:0}
.fic-step-body ul,.fic-step-body ol{margin:6px 0;padding-left:22px}
.fic-step-body li{margin:4px 0}
.fic-step-body b{color:var(--dsw-alias-label-primary);font-weight:600}
.fic-step-body blockquote{margin:12px 0;padding:10px 16px;border-left:2px solid var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-family:"Songti SC","Noto Serif SC",serif;font-size:14px}
.fic-prose-foot{margin-top:26px;padding-top:16px;border-top:1px solid var(--dsw-alias-border-l1);font-size:13px;color:var(--dsw-alias-label-tertiary)}

/* ── 控件 ───────────────────────────────────────────── */
.fic-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:5px 11px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background .12s ease,color .12s ease,border-color .12s ease}
.fic-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.fic-btn:disabled{opacity:.5;cursor:default}
.fic-btn-sm{padding:3px 9px;font-size:11.5px}
.fic-btn-line{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.fic-btn-line:hover{border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}
.fic-btn-primary{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.fic-btn-primary:hover{background:var(--dsw-alias-button-primary-hover);color:var(--dsw-alias-label-primary-foreground)}
.fic-btn-icon{display:inline-flex;opacity:.9}
.fic-iconbtn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border:0;border-radius:5px;background:none;color:var(--dsw-alias-label-tertiary);cursor:pointer;flex:0 0 auto}
.fic-iconbtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.fic-iconbtn.is-danger:hover{color:var(--dsw-alias-state-error-primary)}
.fic-btn:focus-visible,.fic-iconbtn:focus-visible,.fic-nav-item:focus-visible,.fic-item:focus-visible,.fic-chapter-row:focus-visible,.fic-volume-row:focus-visible,.fic-filter:focus-visible,.fic-pick:focus-visible,.fic-check:focus-visible,.fic-line-row:focus-visible,.fic-thread-row:focus-visible,.fic-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}


/* ── 首次进入 / 书架 ─────────────────────────────────── */
.fic-welcome{height:100%;display:flex;align-items:center;justify-content:center;padding:32px 32px 64px;overflow:auto}
.fic-welcome-inner{width:100%;max-width:440px;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.fic-mark-lg{width:46px;height:46px;font-size:23px;border-radius:6px;margin-bottom:8px}
.fic-welcome-title{font-size:34px;font-weight:600;line-height:1.25;margin:0}
.fic-welcome-sub{font-size:14px;line-height:1.85;color:var(--dsw-alias-label-secondary);margin:0 0 10px}
.fic-welcome-form{display:grid;grid-template-columns:1.4fr 1fr;gap:12px 14px;width:100%;margin-bottom:6px}
.fic-welcome-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;width:100%;padding-top:6px}

.fic-bookswitch{display:inline-flex;align-items:center;gap:7px;min-width:0;max-width:40vw;border:0;border-radius:6px;background:none;color:inherit;font:inherit;padding:4px 8px 4px 6px;cursor:pointer;text-align:left}
.fic-bookswitch:hover{background:var(--dsw-alias-interactive-bg-hover)}
.fic-bookswitch .fic-top-title{max-width:34vw}
.fic-caret{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1;flex:0 0 auto}
.fic-book-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(286px,1fr));gap:14px;margin:22px 0 14px}
.fic-book{position:relative;display:flex;flex-direction:row;align-items:flex-start;gap:14px;padding:16px 16px 12px 20px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-1);transition:border-color .12s ease}
.fic-book:hover{border-color:var(--dsw-alias-border-l2)}
.fic-book.is-active{border-color:var(--dsw-alias-brand-primary)}
.fic-book-spine{position:absolute;left:0;top:12px;bottom:12px;width:2px;border-radius:2px;background:var(--dsw-alias-border-l2)}
.fic-book.is-active .fic-book-spine{background:var(--dsw-alias-brand-primary)}
.fic-book-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:7px}
.fic-book-coverwrap{flex:0 0 74px;display:flex;flex-direction:column;align-items:center;gap:5px}
.fic-book-cover{width:74px;height:102px;padding:0;border:1px solid var(--dsw-alias-border-l2);border-radius:3px;background:var(--dsw-alias-bg-layer-2);overflow:hidden;cursor:pointer;display:grid;place-items:center;transition:border-color .12s ease}
.fic-book-cover:hover{border-color:var(--dsw-alias-brand-primary)}
.fic-book-cover img{width:100%;height:100%;object-fit:cover;display:block}
.fic-book-covertext{width:100%;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.fic-book-covertext::before{content:"";display:block;width:16px;height:1px;background:var(--dsw-alias-brand-primary);opacity:.7}
.fic-book-covertext b{font-size:12px;line-height:1.45;font-weight:600;color:var(--dsw-alias-label-primary);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.fic-book-covertext small{font-size:9px;color:var(--dsw-alias-label-tertiary);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fic-cover-hint{font-size:9.5px;color:var(--dsw-alias-label-dimmed);white-space:nowrap}
.fic-cover-link{border:0;background:none;padding:0;font:inherit;font-size:9.5px;color:var(--dsw-alias-label-tertiary);cursor:pointer;white-space:nowrap}
.fic-cover-link:hover{color:var(--dsw-alias-brand-primary);text-decoration:underline}
.fic-book-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.fic-book-title{margin:0;font-size:18px;font-weight:600;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fic-book-rename{flex:1;min-width:0;border:0;border-bottom:1px solid var(--dsw-alias-brand-primary);background:none;color:var(--dsw-alias-label-primary);font-family:"Songti SC","Noto Serif SC",serif;font-size:18px;font-weight:600;padding:0 0 2px;outline:none}
.fic-book-current{font-size:10px;color:var(--dsw-alias-brand-primary);border:1px solid var(--dsw-alias-brand-primary);border-radius:4px;padding:0 5px;flex:0 0 auto}
.fic-book-meta{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.fic-book-stats{display:flex;gap:16px;font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.fic-book-stats b{font-weight:600;color:var(--dsw-alias-label-primary)}
.fic-book-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 8px;margin-top:4px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1);font-size:10.5px}
.fic-book-actions{display:flex;align-items:center;gap:2px}
.fic-create-box{margin:18px 0 4px;padding:16px;border:1px dashed var(--dsw-alias-border-l2);border-radius:9px}
.fic-create-box .fic-form{grid-template-columns:2fr 1fr}
.fic-create-actions{display:flex;align-items:center;gap:10px;margin-top:10px}
.fic-shelf-note{margin-top:18px;font-size:11px;color:var(--dsw-alias-label-dimmed)}
.fic-rail-spacer{flex:1;min-height:16px}
.fic-nav-item.is-shelf{margin-top:0;padding-top:11px;border-top:1px solid var(--dsw-alias-border-l1);border-radius:0 0 7px 7px}

/* ── 状态 ───────────────────────────────────────────── */
.fic-status{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.fic-status-dot{width:5px;height:5px;border-radius:50%;background:currentColor;display:inline-block;flex:0 0 auto}
.fic-status.is-ok{color:var(--dsw-alias-state-success-primary)}
.fic-status.is-live{color:var(--dsw-alias-brand-primary)}
.fic-status.is-warn{color:var(--dsw-alias-state-warn-primary)}
.fic-status.is-danger{color:var(--dsw-alias-state-error-primary)}
.fic-status.is-dim{color:var(--dsw-alias-label-dimmed)}

.fic-tip{margin-top:22px;padding:12px 16px;border-left:2px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--dsw-alias-label-secondary);border-radius:0 6px 6px 0}
.fic-tip strong{display:block;font-size:12px;color:var(--dsw-alias-label-primary);margin-bottom:4px}
.fic-tip p{margin:0;line-height:1.8}

@media (max-width:1180px){
  .fic-form{grid-template-columns:repeat(2,minmax(0,1fr))}
  .fic-stats{grid-template-columns:repeat(3,1fr)}
  .fic-check-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:820px){
  .fic-split{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(120px,34%) minmax(0,1fr)}
  .fic-split-list{border-right:0;border-bottom:1px solid var(--dsw-alias-border-l1)}
}
@media (max-width:920px){
  .fic-rail{flex-basis:56px;width:56px;padding:12px 6px}
  .fic-rail .fic-nav-item{justify-content:center;padding:8px 0}
  .fic-rail .fic-nav-item > span:not(.fic-nav-icon){display:none}
  .fic-rail-foot{display:none}
  .fic-columns{grid-template-columns:1fr}
  .fic-start{grid-template-columns:1fr}
  .fic-hero-side{display:none}
  .fic-page{padding:20px 18px 48px}
  .fic-detail-pad{padding:18px 18px 48px}
}
`
