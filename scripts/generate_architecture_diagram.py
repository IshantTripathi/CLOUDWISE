import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

fig, ax = plt.subplots(figsize=(14, 8.5), dpi=200)
ax.set_xlim(0, 14)
ax.set_ylim(0, 8.5)
ax.axis('off')
fig.patch.set_facecolor('#f8fafc')

# Title Banner
banner = FancyBboxPatch((0.4, 7.45), 13.2, 0.8, boxstyle="round,pad=0.06,rounding_size=0.14",
                        facecolor='#0a1633', edgecolor='#1d4ed8', linewidth=1.8)
ax.add_patch(banner)
ax.text(7.0, 7.98, 'CloudWise — Technical Architecture Diagram',
        color='white', fontsize=17, fontweight='bold', ha='center', va='center', family='DejaVu Sans')
ax.text(7.0, 7.64, 'ABES Cloud Hackathon 2026 · Problem 2 · Zero-Cost Serverless Stack (Next.js + Vercel Hobby + Neon PostgreSQL)',
        color='#93c5fd', fontsize=10, ha='center', va='center', family='DejaVu Sans')

def draw_box(x, y, w, h, title, lines, bg, edge, title_color='#0f172a', tag=None, tag_bg='#1d4ed8'):
    box = FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.05,rounding_size=0.14",
                         facecolor=bg, edgecolor=edge, linewidth=1.6)
    ax.add_patch(box)
    ax.text(x + 0.22, y + h - 0.30, title, color=title_color, fontsize=11.5, fontweight='bold', va='center')
    if tag:
        tb = FancyBboxPatch((x + w - 1.55, y + h - 0.44), 1.38, 0.28,
                            boxstyle="round,pad=0.02,rounding_size=0.08",
                            facecolor=tag_bg, edgecolor='none')
        ax.add_patch(tb)
        ax.text(x + w - 0.86, y + h - 0.30, tag, color='white', fontsize=8, fontweight='bold', ha='center', va='center')
    for idx, line in enumerate(lines):
        ax.text(x + 0.22, y + h - 0.68 - idx * 0.28, line, color='#334155', fontsize=9.2, va='center')

def draw_arrow(x1, y1, x2, y2, label=''):
    arr = FancyArrowPatch((x1, y1), (x2, y2), arrowstyle='-|>', mutation_scale=15,
                          color='#1e40af', linewidth=1.8, connectionstyle='arc3,rad=0.0')
    ax.add_patch(arr)
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        ax.text(mx, my + 0.16, label, fontsize=8.2, fontweight='bold', color='#1e3a8a',
                ha='center', va='center',
                bbox=dict(boxstyle='round,pad=0.18', facecolor='#eff6ff', edgecolor='#bfdbfe', lw=0.8))

# Layer 1: Client
draw_box(0.5, 4.9, 3.4, 2.1, '1. Client Browser', [
    '• Desktop, Tablet & Mobile UI',
    '• Light / Dark Mode Dashboard',
    '• Recharts Interactive Plots',
    '• Client-Side PDF Report Export',
    '• Shareable /scenario/[id] URLs'
], '#ffffff', '#3b82f6', tag='USER', tag_bg='#2563eb')

# Layer 2: Frontend & Edge CDN
draw_box(4.8, 4.9, 4.2, 2.1, '2. Vercel Edge & Next.js UI', [
    '• Next.js 14 App Router + TypeScript',
    '• Tailwind CSS SaaS Interface (9 Pages)',
    '• Global CDN Static Asset Delivery',
    '• Automatic HTTPS & Scale-to-Zero',
    '• Free Tier: 100 GB Bandwidth / mo'
], '#eff6ff', '#2563eb', tag='PaaS', tag_bg='#1d4ed8')

# Layer 3: Serverless API & Engines
draw_box(9.8, 4.4, 3.7, 2.6, '3. Serverless API & Engines', [
    '• GET /health (Git Commit + Roll No)',
    '• POST /api/estimate (Zod Validated)',
    '• CRUD /api/scenarios & /compare',
    '• Recommendation & Conflict Engine',
    '• ABES Rate Card + Mixed Plan',
    '• 24-Hr Elasticity & Break-Even'
], '#eef2ff', '#4f46e5', tag='FaaS / PaaS', tag_bg='#4338ca')

# Layer 4: Neon PostgreSQL
draw_box(7.3, 0.9, 6.2, 2.5, '4. Neon PostgreSQL Database (Free Tier — 1 GB)', [
    '• Stateless Persistence via node-postgres (pg) + TLS SSL',
    '• Table 1: scenarios (UUID PK, name, description, timestamps)',
    '• Table 2: workload_inputs (users, RPS, storage, transfer, 24h JSONB)',
    '• Table 3: cost_estimates (models, cheapest cost, mixed & break-even)',
    '• Table 4: simulation_results (peak VMs, SLA breaches, savings, 24h JSONB)',
    '• Scales to Zero after 5 min idle · Zero Credit Card Required'
], '#ecfdf5', '#059669', tag='DBaaS / PaaS', tag_bg='#047857')

# Layer 5: GitHub + Config
draw_box(0.5, 0.9, 5.9, 2.5, '5. Source Control, CI/CD & System Config', [
    '• Public GitHub Repository (Steady Commits, Zero Secrets)',
    '• Auto-Deploy to Vercel Hobby on Push to main',
    '• VERCEL_GIT_COMMIT_SHA → Live GET /health Endpoint',
    '• Single Config: src/config/cloudwise.config.ts',
    '  (70% Target Utilization · Min 1 VM · 1-Hr Scale-Up Delay)',
    '• Automated QA: Vitest Unit/DB Tests + TypeScript + ESLint'
], '#fefce8', '#ca8a04', tag='SaaS / DevOps', tag_bg='#a16207')

# Arrows
draw_arrow(3.92, 5.95, 4.78, 5.95, 'HTTPS')
draw_arrow(9.02, 5.95, 9.78, 5.95, 'REST JSON')
draw_arrow(11.65, 4.38, 11.65, 3.44, 'SQL / SSL')
draw_arrow(3.45, 3.44, 6.9, 4.88, 'Git Push → CI/CD')

# Footer
ax.text(7.0, 0.35, 'All cloud services run strictly on approved Free Tiers (Vercel Hobby + Neon Free + GitHub Public) · Total Cost: ₹0',
        color='#475569', fontsize=9.5, style='italic', ha='center', va='center')

plt.tight_layout(pad=0.3)
plt.savefig('/working_dir/c_a483ced23b63b5d7/cloudwise/docs/architecture-diagram.png', dpi=220, facecolor=fig.get_facecolor())
plt.savefig('/working_dir/c_a483ced23b63b5d7/cloudwise/docs/architecture-diagram.pdf', facecolor=fig.get_facecolor())
print("DIAGRAMS_GENERATED")
