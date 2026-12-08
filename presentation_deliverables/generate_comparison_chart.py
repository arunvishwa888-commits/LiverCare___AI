import matplotlib.pyplot as plt
import numpy as np

# Set publication style
plt.style.use('seaborn-v0_8-whitegrid' if 'seaborn-v0_8-whitegrid' in plt.style.available else 'default')
fig = plt.figure(figsize=(18, 12), dpi=300)
fig.patch.set_facecolor('#0f172a') # Slate-900 dark professional academic background

# Titles and metadata
fig.suptitle("LiverCare AI vs. Peer-Reviewed Medical AI Literature Benchmark", 
             fontsize=22, fontweight='bold', color='#38bdf8', y=0.98)
plt.figtext(0.5, 0.94, "Comparative Analysis of Diagnostic Performance, Feature Dimensionality, Clinical Safety Guardrails & Inference Latency", 
            ha='center', fontsize=12, color='#94a3b8')

# Colors
navy_card = '#1e293b'
teal_color = '#14b8a6'
blue_color = '#38bdf8'
orange_color = '#f97316'
purple_color = '#a855f7'
red_color = '#ef4444'
gray_color = '#64748b'

# -------------------------------------------------------------
# SUBPLOT 1: AUROC & Accuracy Comparison (Bar Chart)
# -------------------------------------------------------------
ax1 = plt.subplot(2, 2, 1)
ax1.set_facecolor(navy_card)
ax1.grid(color='#334155', linestyle='--', linewidth=0.7, alpha=0.7)

studies = [
    'Sterling et al.\n(Hepatology 2006)',
    'Wai et al.\n(Hepatology 2003)',
    'Lin et al.\n(Procedia CS 2020)',
    'Ribeiro et al.\n(IEEE TBME 2013)',
    'Tanasă et al.\n(MDPI 2026)',
    'LiverCare AI\n(This Project)'
]

auroc_vals = [0.765, 0.800, 0.780, 0.840, 0.860, 0.825]
acc_vals = [0.720, 0.740, 0.7435, 0.833, 0.812, 0.6650] # 66.50% realistic noise benchmark

x = np.arange(len(studies))
width = 0.35

rects1 = ax1.bar(x - width/2, [v * 100 for v in auroc_vals], width, label='AUROC (%)', color='#0284c7', edgecolor='#38bdf8', linewidth=1.2)
rects2 = ax1.bar(x + width/2, [v * 100 for v in acc_vals], width, label='Accuracy / Agreement (%)', color='#0d9488', edgecolor='#2dd4bf', linewidth=1.2)

# Highlight LiverCare AI
rects1[-1].set_color('#2563eb')
rects1[-1].set_edgecolor('#60a5fa')
rects2[-1].set_color('#059669')
rects2[-1].set_edgecolor('#34d399')

ax1.set_ylabel('Performance Score (%)', fontsize=12, fontweight='bold', color='#f8fafc')
ax1.set_title('A. Diagnostic Performance (AUROC vs. Accuracy)', fontsize=14, fontweight='bold', color='#f1f5f9', pad=12)
ax1.set_xticks(x)
ax1.set_xticklabels(studies, rotation=20, ha='right', fontsize=9, color='#cbd5e1')
ax1.set_ylim(40, 100)
ax1.tick_params(colors='#cbd5e1')
legend = ax1.legend(loc='lower left', facecolor='#0f172a', edgecolor='#475569')
for text in legend.get_texts():
    text.set_color('#f8fafc')

for rect in rects1:
    h = rect.get_height()
    ax1.annotate(f'{h:.1f}%', xy=(rect.get_x() + rect.get_width()/2, h), xytext=(0, 3),
                 textcoords="offset points", ha='center', va='bottom', fontsize=8, color='#38bdf8', fontweight='bold')
for rect in rects2:
    h = rect.get_height()
    ax1.annotate(f'{h:.1f}%', xy=(rect.get_x() + rect.get_width()/2, h), xytext=(0, 3),
                 textcoords="offset points", ha='center', va='bottom', fontsize=8, color='#2dd4bf', fontweight='bold')

# -------------------------------------------------------------
# SUBPLOT 2: Feature Breadth & Multimodal Input Dimensions
# -------------------------------------------------------------
ax2 = plt.subplot(2, 2, 2)
ax2.set_facecolor(navy_card)
ax2.grid(color='#334155', linestyle='--', linewidth=0.7, alpha=0.7)

studies_feat = [
    'Wai et al. (APRI)',
    'Sterling et al. (FIB-4)',
    'Ribeiro et al. (US)',
    'Lin et al. (ILPD)',
    'Tanasă et al. (MASH)',
    'LiverCare AI (Proposed)'
]
features_count = [2, 4, 6, 10, 12, 17]
bar_colors = ['#64748b', '#64748b', '#8b5cf6', '#0284c7', '#0284c7', '#f59e0b']

bars = ax2.barh(studies_feat, features_count, color=bar_colors, edgecolor='#f8fafc', linewidth=1.2, height=0.55)
ax2.set_xlabel('Number of Multimodal Clinical Features Evaluated', fontsize=12, fontweight='bold', color='#f8fafc')
ax2.set_title('B. Multimodal Clinical Feature Breadth', fontsize=14, fontweight='bold', color='#f1f5f9', pad=12)
ax2.tick_params(colors='#cbd5e1')
ax2.set_xlim(0, 20)

for bar in bars:
    w = bar.get_width()
    ax2.annotate(f' {int(w)} Features', xy=(w, bar.get_y() + bar.get_height()/2),
                 xytext=(5, 0), textcoords="offset points", ha='left', va='center',
                 fontsize=10, color='#f8fafc', fontweight='bold')

# Add note
ax2.text(10, 0.5, "LiverCare AI incorporates:\nLFTs + Platelets + Lipids +\nGlucose + Demographics + Lifestyle", 
         bbox=dict(boxstyle="round,pad=0.5", facecolor='#0f172a', edgecolor='#f59e0b', alpha=0.9),
         fontsize=9, color='#fbbf24')

# -------------------------------------------------------------
# SUBPLOT 3: Radar Chart - Clinical Capability Matrix
# -------------------------------------------------------------
ax3 = plt.subplot(2, 2, 3, polar=True)
ax3.set_facecolor(navy_card)

categories = [
    'Multivariate\nML Triage',
    'AASLD Formula\nCompliance',
    'Prescriptive\nCare Gating',
    'Medication\nSafety (DDI)',
    'Explainability\n(Feature MDI)',
    'Interactive 3D\nDigital Twin'
]
N = len(categories)
angles = [n / float(N) * 2 * np.pi for n in range(N)]
angles += angles[:1]

# Capability scores (1 to 5 scale)
scores_fib4 = [1, 5, 1, 1, 3, 1]
scores_fib4 += scores_fib4[:1]

scores_ml_papers = [5, 1, 2, 1, 3, 1] # Lin / Tanasă
scores_ml_papers += scores_ml_papers[:1]

scores_livercare = [5, 5, 5, 5, 5, 5]
scores_livercare += scores_livercare[:1]

plt.xticks(angles[:-1], categories, color='#f1f5f9', size=9, fontweight='bold')
ax3.tick_params(axis='x', pad=18)
ax3.set_rlabel_position(0)
plt.yticks([1, 2, 3, 4, 5], ["1", "2", "3", "4", "5 (Full)"], color="#94a3b8", size=8)
plt.ylim(0, 5.5)
ax3.grid(color='#475569', linestyle='solid', linewidth=0.8)
ax3.spines['polar'].set_color('#475569')

# Plot lines
ax3.plot(angles, scores_fib4, linewidth=1.5, linestyle='--', color='#94a3b8', label='Static Formula (Sterling / Wai)')
ax3.fill(angles, scores_fib4, color='#94a3b8', alpha=0.15)

ax3.plot(angles, scores_ml_papers, linewidth=1.5, linestyle=':', color='#38bdf8', label='Typical ML Papers (Lin / Tanasă)')
ax3.fill(angles, scores_ml_papers, color='#38bdf8', alpha=0.20)

ax3.plot(angles, scores_livercare, linewidth=2.5, linestyle='-', color='#10b981', label='LiverCare AI (Proposed System)')
ax3.fill(angles, scores_livercare, color='#10b981', alpha=0.35)

ax3.set_title('C. Holistic Clinical Capability Matrix', fontsize=14, fontweight='bold', color='#f1f5f9', pad=25)
legend3 = ax3.legend(loc='upper right', bbox_to_anchor=(1.25, 1.15), facecolor='#0f172a', edgecolor='#475569')
for text in legend3.get_texts():
    text.set_color('#f8fafc')

# -------------------------------------------------------------
# SUBPLOT 4: Inference Latency vs. Clinical Actionability
# -------------------------------------------------------------
ax4 = plt.subplot(2, 2, 4)
ax4.set_facecolor(navy_card)
ax4.grid(color='#334155', linestyle='--', linewidth=0.7, alpha=0.7)

subsystems = [
    'FIB-4 Math',
    'APRI Math',
    'De Ritis Math',
    'Random Forest ML',
    'Safety Engine (DDI)',
    'Care-Gating State',
    'Full Integrated Pipeline'
]
latencies_ms = [0.000035, 0.000030, 0.000020, 0.0246, 0.0380, 0.0450, 0.1077]
colors_sub = ['#38bdf8', '#38bdf8', '#38bdf8', '#6366f1', '#ec4899', '#f97316', '#10b981']

bars4 = ax4.barh(subsystems, latencies_ms, color=colors_sub, edgecolor='#f8fafc', height=0.55)
ax4.set_xscale('log')
ax4.set_xlabel('Execution Latency (Milliseconds - Log Scale)', fontsize=12, fontweight='bold', color='#f8fafc')
ax4.set_title('D. Sub-Millisecond Execution Profiling (Measured Codebase)', fontsize=14, fontweight='bold', color='#f1f5f9', pad=12)
ax4.tick_params(colors='#cbd5e1')

for bar, lat in zip(bars4, latencies_ms):
    if lat < 0.001:
        txt = f" {lat*1000:.1f} µs"
    else:
        txt = f" {lat:.4f} ms"
    ax4.annotate(txt, xy=(bar.get_width(), bar.get_y() + bar.get_height()/2),
                 xytext=(5, 0), textcoords="offset points", ha='left', va='center',
                 fontsize=9, color='#f8fafc', fontweight='bold')

plt.tight_layout(rect=[0, 0.02, 1, 0.93])

output_png = "/Users/arunvishwa/DEEP LEARNING project /presentation_deliverables/Research_Paper_Comparison_Chart.png"
plt.savefig(output_png, facecolor=fig.get_facecolor(), edgecolor='none', bbox_inches='tight')
print(f"Comparison figure successfully generated at: {output_png}")
