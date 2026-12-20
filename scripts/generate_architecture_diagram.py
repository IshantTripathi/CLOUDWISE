import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

fig, ax = plt.subplots(figsize=(14.5, 8.6), dpi=200)
ax.set_xlim(0, 14.5)
ax.set_ylim(0, 8.6)
ax.axis('off')
fig.patch.set_facecolor('#f8fafc')

# Title Banner
banner = FancyBboxPatch((0.4, 7.5), 13.7, 0.82, boxstyle="round,pad=0.06,rounding_size=0.14",
                        facecolor='#0a1633', edgecolor='#1d4ed8', linewidth=1.8)
ax.add_patch(banner)
ax.text(7.25, 8.04, 'CloudWise — Technical Architecture Diagram',
        color='white', fontsize=17, fontweight='bold', ha='center', va='center', family='DejaVu Sans')
ax.text(7.25, 7.68, 'ABES Cloud Hackathon 2026 · Problem 2 · Zero-Cost Serverless Stack (Next.js + Vercel Hobby + Neon PostgreSQL)',
        color='#93c5fd', fontsize=10, ha='center', va='center', family='DejaVu Sans')

def draw_box(x, y, w, h, title, lines, bg, edge, title_color='#0f172a', tag=None, tag_bg='#1d4ed8'):
    box = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.05,rounding_size=0.14",
                         facecolor=bg, edgecolor=edge, linewidth=1.6)
    ax.add_patch(box)
    ax.text(x + 0.22, y + h - 0.30, title, color=title_color, fontsize=10.5, fontweight='bold', va='center')
    if tag:
        tb_w = 1.25
        tb = FancyBboxPatch((x + w - tb_w - 0.14, y + h - 0.43), tb_w, 0.26,
                            boxstyle="round,pad=0.02,rounding_size=0.08",
                            facecolor=tag_bg, edgecolor='none')
        ax.add_patch(tb)
        ax.text(x + w - tb_w / 2 - 0.14, y + h - 0.30, tag, color='white', fontsize=7.8,
                fontweight='bold', ha='center', va='center')
    for idx, line in enumerate(lines):
        ax.text(x + 0.22, y + h - 0.70 - idx * 0.28, line, color='#334155', fontsize=9.0, va='center')

def draw_arrow(x1, y1, x2, y2, label=''):
    arr = FancyArrowPatch((x1, y1), (x2, y2), arrowstyle='-|>', mutation_scale=15,
                          color='#1e40af', linewidth=1.8)
    ax.add_patch(arr)
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        ax.text(mx, my + 0.16, label, fontsize=8.0, fontweight='bold', color='#1e3a8a',
                ha='center', va='center',
                bbox=dict(boxstyle='round,pad=0.18', facecolor='#eff6ff', edgecolor='#bfdbfe', lw=0.8))

# Layer 1: Client
draw_box(0.45, 4.95, 3.55, 2.15, '1. Client Browser', [
    '• Desktop, Tablet & Mobile UI',
    '• Light / Dark Mode Dashboard',
    '• Recharts Interactive Plots',
    '• Client-Side PDF Report Export',
    '• Shareable /scenario/[id] URLs'
], '#ffffff', '#3b82f6', tag='USER', tag_bg='#2563eb')

# Layer 2: Frontend & Edge CDN
draw_box(4.85, 4.95, 4.25, 2.15, '2. Vercel Edge & UI', [
    '• Next.js 14 App Router + TypeScript',
    '• Tailwind CSS SaaS Interface (9 Pages)',
    '• Global CDN Static Asset Delivery',
    '• Automatic HTTPS & Scale-to-Zero',
    '• Free Tier: 100 GB Bandwidth / mo'
], '#eff6ff', '#2563eb', tag='PaaS', tag_bg='#1d4ed8')

# Layer 3: Serverless API & Engines
draw_box(9.95, 4.45, 4.10, 2.65, '3. Serverless API', [
    '• GET /health (Git Commit + Roll No)',
    '• POST /api/estimate (Zod Validated)',
    '• CRUD /api/scenarios & /compare',
    '• Recommendation & Conflict Engine',
    '• ABES Rate Card + Mixed Plan',
    '• 24-Hr Elasticity & Break-Even'
], '#eef2ff', '#4f46e5', tag='FaaS / PaaS', tag_bg='#4338ca')

# Layer 4: Neon PostgreSQL
draw_box(7.45, 0.9, 6.60, 2.55, '4. Neon PostgreSQL (Free Tier — 1 GB)', [
    '• Stateless Persistence via node-postgres (pg) + TLS SSL',
    '• Table 1: scenarios (UUID PK, name, description, timestamps)',
    '• Table 2: workload_inputs (users, RPS, storage, transfer, 24h JSONB)',
    '• Table 3: cost_estimates (models, cheapest cost, mixed & break-even)',
    '• Table 4: simulation_results (peak VMs, SLA breaches, savings, 24h JSONB)',
    '• Scales to Zero after 5 min idle · Zero Credit Card Required'
], '#ecfdf5', '#059669', tag='DBaaS', tag_bg='#047857')

# Layer 5: GitHub + Config
draw_box(0.45, 0.9, 6.15, 2.55, '5. Source Control & Config', [
    '• Public GitHub Repository (Steady Commits, Zero Secrets)',
    '• Auto-Deploy to Vercel Hobby on Push to main',
    '• VERCEL_GIT_COMMIT_SHA → Live GET /health Endpoint',
    '• Single Config: src/config/cloudwise.config.ts',
    '  (70% Target Utilization · Min 1 VM · 1-Hr Scale-Up Delay)',
    '• Automated QA: Vitest Unit/DB Tests + TypeScript + ESLint'
], '#fefce8', '#ca8a04', tag='SaaS / CI', tag_bg='#a16207')

# Arrows
draw_arrow(4.02, 6.02, 4.83, 6.02, 'HTTPS')
draw_arrow(9.12, 6.02, 9.93, 6.02, 'REST JSON')
draw_arrow(12.00, 4.43, 12.00, 3.48, 'SQL / SSL')
draw_arrow(3.55, 3.48, 6.95, 4.93, 'Git Push → CI/CD')

# Footer
ax.text(7.25, 0.35, 'All cloud services run strictly on approved Free Tiers (Vercel Hobby + Neon Free + GitHub Public) · Total Cost: ₹0',
        color='#475569', fontsize=9.5, style='italic', ha='center', va='center')

plt.tight_layout(pad=0.3)
plt.savefig('/working_dir/c_a483ced23b63b5d7/cloudwise/docs/architecture-diagram.png', dpi=220, facecolor=fig.get_facecolor())
plt.savefig('/working_dir/c_a483ced23b63b5d7/cloudwise/docs/architecture-diagram.pdf', facecolor=fig.get_facecolor())
print("DIAGRAMS_REGENERATED")
