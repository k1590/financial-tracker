/* ============================
   FINFLOW — APPLICATION LOGIC
   ============================ */

// ===== CATEGORY MAPPINGS =====
const CATEGORY_META = {
    rent: { icon: '🏠', label: 'Rent / Housing', bucket: 'needs' },
    groceries: { icon: '🛒', label: 'Groceries', bucket: 'needs' },
    utilities: { icon: '💡', label: 'Utilities / Bills', bucket: 'needs' },
    transport: { icon: '🚗', label: 'Transport', bucket: 'needs' },
    insurance: { icon: '🛡️', label: 'Insurance', bucket: 'needs' },
    healthcare: { icon: '🏥', label: 'Healthcare', bucket: 'needs' },
    dining: { icon: '🍔', label: 'Dining Out', bucket: 'wants' },
    entertainment: { icon: '🎬', label: 'Entertainment', bucket: 'wants' },
    shopping: { icon: '🛍️', label: 'Shopping', bucket: 'wants' },
    subscriptions: { icon: '📺', label: 'Subscriptions', bucket: 'wants' },
    travel: { icon: '✈️', label: 'Travel', bucket: 'wants' },
    savings: { icon: '💰', label: 'Savings', bucket: 'savings' },
    investments: { icon: '📈', label: 'Investments', bucket: 'savings' },
    debt: { icon: '💳', label: 'Debt Repayment', bucket: 'savings' },
};

const CHART_COLORS = [
    '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#8b5cf6',
    '#f97316', '#06b6d4', '#ef4444', '#84cc16', '#e879f9',
    '#14b8a6', '#fb923c', '#a78bfa', '#f472b6',
];

// ===== STATE =====
let state = loadState();

function defaultState() {
    return {
        income: 0,
        expenses: [],
        goal: { name: '', target: 0 },
    };
}

function loadState() {
    try {
        const raw = localStorage.getItem('finflow_state');
        if (raw) return JSON.parse(raw);
    } catch (_) { }
    return defaultState();
}

function saveState() {
    localStorage.setItem('finflow_state', JSON.stringify(state));
}

// ===== DERIVED DATA =====
function bucketTotals() {
    const totals = { needs: 0, wants: 0, savings: 0 };
    state.expenses.forEach(e => {
        const meta = CATEGORY_META[e.category];
        if (meta) totals[meta.bucket] += e.amount;
    });
    return totals;
}

function totalSpent() {
    return state.expenses.reduce((s, e) => s + e.amount, 0);
}

function categoryTotals() {
    const map = {};
    state.expenses.forEach(e => {
        if (!map[e.category]) map[e.category] = 0;
        map[e.category] += e.amount;
    });
    return map;
}

// ===== RENDER ALL =====
function render() {
    renderDashboard();
    renderBudget();
    renderExpenseList();
    renderCategoryChart();
    renderHeroDonut();
    renderSavingsGoal();
    renderTips();
}

// ----- Dashboard Cards -----
function renderDashboard() {
    const spent = totalSpent();
    const remaining = Math.max(state.income - spent, 0);
    const bt = bucketTotals();

    document.getElementById('cardIncome').textContent = formatCurrency(state.income);
    document.getElementById('cardSpent').textContent = formatCurrency(spent);
    document.getElementById('cardRemaining').textContent = formatCurrency(remaining);
    document.getElementById('cardSaved').textContent = formatCurrency(bt.savings);
}

// ----- Budget Breakdown -----
function renderBudget() {
    const bt = bucketTotals();
    const alloc = {
        needs: state.income * 0.5,
        wants: state.income * 0.3,
        savings: state.income * 0.2,
    };

    ['needs', 'wants', 'savings'].forEach(bucket => {
        const spent = bt[bucket];
        const allocated = alloc[bucket];
        const pct = allocated > 0 ? Math.min((spent / allocated) * 100, 100) : 0;

        document.getElementById(`${bucket}Fill`).style.width = pct + '%';
        document.getElementById(`${bucket}Alloc`).textContent = formatCurrency(allocated);

        if (bucket === 'savings') {
            document.getElementById('savingsSaved').textContent = formatCurrency(spent);
        } else {
            document.getElementById(`${bucket}Spent`).textContent = formatCurrency(spent);
        }
    });
}

// ----- Expense List -----
function renderExpenseList() {
    const list = document.getElementById('expenseList');
    const empty = document.getElementById('emptyExpenses');
    const count = document.getElementById('expenseCount');

    if (state.expenses.length === 0) {
        list.innerHTML = '';
        list.appendChild(createEmptyState());
        count.textContent = '0 items';
        return;
    }

    count.textContent = `${state.expenses.length} item${state.expenses.length > 1 ? 's' : ''}`;

    // Sort newest first
    const sorted = [...state.expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

    list.innerHTML = sorted.map(e => {
        const meta = CATEGORY_META[e.category] || { icon: '📦', label: e.category };
        return `
        <div class="expense-item" data-id="${e.id}">
            <div class="expense-item-left">
                <span class="expense-cat-icon">${meta.icon}</span>
                <div class="expense-item-info">
                    <span class="expense-item-name">${escapeHTML(e.name)}</span>
                    <span class="expense-item-date">${meta.label} · ${formatDate(e.date)}</span>
                </div>
            </div>
            <span class="expense-item-amount">-${formatCurrency(e.amount)}</span>
            <button class="expense-delete" onclick="deleteExpense('${e.id}')" title="Delete">✕</button>
        </div>`;
    }).join('');
}

function createEmptyState() {
    const div = document.createElement('div');
    div.className = 'empty-state';
    div.id = 'emptyExpenses';
    div.innerHTML = '<span class="empty-icon">📝</span><p>No expenses logged yet. Start tracking!</p>';
    return div;
}

// ----- Category Chart (Bar Chart) -----
function renderCategoryChart() {
    const canvas = document.getElementById('categoryChart');
    const ctx = canvas.getContext('2d');
    const legend = document.getElementById('chartLegend');
    const ct = categoryTotals();
    const entries = Object.entries(ct).sort((a, b) => b[1] - a[1]);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    legend.innerHTML = '';

    if (entries.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.font = '14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Add expenses to see chart', canvas.width / 2, canvas.height / 2);
        return;
    }

    const maxVal = Math.max(...entries.map(e => e[1]));
    const barH = 24;
    const gap = 10;
    const labelW = 100;
    const valW = 70;
    const chartW = canvas.width - labelW - valW - 20;
    const startY = 20;

    // Adjust canvas height to fit all bars
    const neededHeight = startY + entries.length * (barH + gap) + 10;
    canvas.height = Math.max(neededHeight, 150);

    entries.forEach(([cat, amount], i) => {
        const meta = CATEGORY_META[cat] || { icon: '📦', label: cat };
        const y = startY + i * (barH + gap);
        const barWidth = maxVal > 0 ? (amount / maxVal) * chartW : 0;
        const color = CHART_COLORS[i % CHART_COLORS.length];

        // Label
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(meta.label, labelW - 8, y + barH / 2 + 4);

        // Bar
        ctx.beginPath();
        roundedRect(ctx, labelW, y, barWidth, barH, 6);
        ctx.fillStyle = color;
        ctx.fill();

        // Value
        ctx.fillStyle = '#f1f5f9';
        ctx.font = '600 12px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(formatCurrency(amount), labelW + barWidth + 8, y + barH / 2 + 4);

        // Legend
        legend.innerHTML += `<span class="legend-item"><span class="legend-color" style="background:${color}"></span>${meta.icon} ${meta.label}</span>`;
    });
}

function roundedRect(ctx, x, y, w, h, r) {
    if (w < r * 2) r = w / 2;
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
}

// ----- Hero Donut Chart -----
function renderHeroDonut() {
    const canvas = document.getElementById('heroDonut');
    const ctx = canvas.getContext('2d');
    const center = canvas.width / 2;
    const radius = 90;
    const lineWidth = 22;
    const bt = bucketTotals();
    const centerLabel = document.getElementById('donutCenterValue');

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (state.income === 0) {
        // Draw empty ring
        ctx.beginPath();
        ctx.arc(center, center, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = lineWidth;
        ctx.stroke();
        centerLabel.textContent = '—';
        return;
    }

    const segments = [
        { value: bt.needs, color: '#f59e0b', label: 'Needs' },
        { value: bt.wants, color: '#ec4899', label: 'Wants' },
        { value: bt.savings, color: '#10b981', label: 'Savings' },
    ];

    const spent = totalSpent();
    const remaining = Math.max(state.income - spent, 0);
    if (remaining > 0) {
        segments.push({ value: remaining, color: 'rgba(255,255,255,0.06)', label: 'Remaining' });
    }

    const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
    let angle = -Math.PI / 2;

    segments.forEach(seg => {
        const sliceAngle = (seg.value / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(center, center, radius, angle, angle + sliceAngle);
        ctx.strokeStyle = seg.color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();
        angle += sliceAngle + 0.04; // tiny gap
    });

    centerLabel.textContent = formatCurrency(state.income);
}

// ----- Savings Goal -----
function renderSavingsGoal() {
    const area = document.getElementById('savingsProgressArea');
    const goal = state.goal;

    if (!goal.name || !goal.target) {
        area.style.display = 'none';
        return;
    }

    area.style.display = 'block';

    const bt = bucketTotals();
    const saved = bt.savings;
    const pct = Math.min((saved / goal.target) * 100, 100);

    document.getElementById('goalNameDisplay').textContent = goal.name;
    document.getElementById('goalPct').textContent = pct.toFixed(1) + '%';
    document.getElementById('goalFill').style.width = pct + '%';
    document.getElementById('goalSaved').textContent = formatCurrency(saved);
    document.getElementById('goalTargetDisplay').textContent = formatCurrency(goal.target);
    document.getElementById('goalRemaining').textContent = formatCurrency(Math.max(goal.target - saved, 0));

    // ETA
    const eta = document.getElementById('savingsEta');
    if (saved > 0 && saved < goal.target) {
        const monthlyRate = saved; // current month's savings
        const monthsLeft = Math.ceil((goal.target - saved) / monthlyRate);
        eta.textContent = `At your current savings rate, you'll reach your goal in ~${monthsLeft} month${monthsLeft > 1 ? 's' : ''}! 🎯`;
    } else if (saved >= goal.target) {
        eta.textContent = '🎉 Congratulations! You\'ve reached your savings goal!';
    } else {
        eta.textContent = 'Start adding savings to see your estimated timeline.';
    }
}

// ----- Smart Tips -----
function renderTips() {
    const grid = document.getElementById('tipsGrid');
    const tips = generateTips();

    if (tips.length === 0) {
        grid.innerHTML = `
        <div class="card tip-card">
            <span class="tip-icon">📊</span>
            <h4>Get Started</h4>
            <p>Enter your monthly income above to receive personalized financial tips.</p>
        </div>`;
        return;
    }

    grid.innerHTML = tips.map(t => `
        <div class="card tip-card ${t.type}">
            <span class="tip-icon">${t.icon}</span>
            <h4>${t.title}</h4>
            <p>${t.text}</p>
        </div>
    `).join('');
}

function generateTips() {
    if (state.income === 0) return [];

    const tips = [];
    const bt = bucketTotals();
    const spent = totalSpent();
    const remaining = state.income - spent;
    const alloc = { needs: state.income * 0.5, wants: state.income * 0.3, savings: state.income * 0.2 };

    // General budget health
    if (spent === 0) {
        tips.push({
            icon: '🎯', title: 'Start Tracking',
            text: `Your monthly budget is ${formatCurrency(state.income)}. Begin logging expenses to get personalized insights.`,
            type: ''
        });
    }

    // Needs overspending
    if (bt.needs > alloc.needs) {
        const over = bt.needs - alloc.needs;
        tips.push({
            icon: '⚠️', title: 'Needs Budget Exceeded',
            text: `You've overspent on needs by ${formatCurrency(over)}. Consider reviewing recurring bills or finding cheaper alternatives for essentials.`,
            type: 'danger'
        });
    } else if (bt.needs > alloc.needs * 0.8 && bt.needs > 0) {
        tips.push({
            icon: '📋', title: 'Needs Budget Alert',
            text: `You've used ${((bt.needs / alloc.needs) * 100).toFixed(0)}% of your needs budget. Be mindful of remaining essential spending this month.`,
            type: 'warning'
        });
    } else if (bt.needs > 0 && bt.needs <= alloc.needs * 0.5) {
        tips.push({
            icon: '✅', title: 'Needs On Track',
            text: `Great control on necessities! You've only used ${((bt.needs / alloc.needs) * 100).toFixed(0)}% of your needs budget.`,
            type: 'good'
        });
    }

    // Wants overspending
    if (bt.wants > alloc.wants) {
        const over = bt.wants - alloc.wants;
        tips.push({
            icon: '🛑', title: 'Wants Budget Exceeded',
            text: `Discretionary spending is over by ${formatCurrency(over)}. Try the "24-hour rule" — wait a day before any non-essential purchase.`,
            type: 'danger'
        });
    } else if (bt.wants > alloc.wants * 0.8 && bt.wants > 0) {
        tips.push({
            icon: '🎯', title: 'Watch Your Wants',
            text: `${((bt.wants / alloc.wants) * 100).toFixed(0)}% of your wants budget is used. Consider free alternatives for entertainment this week.`,
            type: 'warning'
        });
    }

    // Savings encouragement
    if (bt.savings >= alloc.savings && alloc.savings > 0) {
        tips.push({
            icon: '🏆', title: 'Savings Goal Met!',
            text: `Amazing! You've saved ${formatCurrency(bt.savings)} this month — meeting your 20% target. Consider investing the surplus!`,
            type: 'good'
        });
    } else if (bt.savings > 0 && bt.savings < alloc.savings) {
        const gap = alloc.savings - bt.savings;
        tips.push({
            icon: '💪', title: 'Keep Saving',
            text: `You're ${formatCurrency(gap)} away from your monthly savings target. Every little bit counts!`,
            type: 'warning'
        });
    } else if (bt.savings === 0 && state.income > 0 && spent > 0) {
        tips.push({
            icon: '🏦', title: 'Start Saving',
            text: `You haven't logged any savings yet. Aim to save at least ${formatCurrency(alloc.savings)} (20% of income) each month.`,
            type: 'danger'
        });
    }

    // Overall health
    if (remaining < 0) {
        tips.push({
            icon: '🚨', title: 'Over Budget!',
            text: `You've exceeded your income by ${formatCurrency(Math.abs(remaining))}. Review all categories and cut non-essential spending immediately.`,
            type: 'danger'
        });
    } else if (remaining > 0 && remaining < state.income * 0.1 && spent > 0) {
        tips.push({
            icon: '⏰', title: 'Budget Running Low',
            text: `Only ${formatCurrency(remaining)} remaining this month. Prioritize only essential expenses.`,
            type: 'warning'
        });
    } else if (remaining > state.income * 0.3 && spent > 0) {
        tips.push({
            icon: '💚', title: 'Healthy Budget',
            text: `You still have ${formatCurrency(remaining)} remaining. Great financial discipline! Consider moving extra to savings.`,
            type: 'good'
        });
    }

    // General tips
    tips.push({
        icon: '💡', title: 'Pro Tip: 50/30/20 Rule',
        text: 'Allocate 50% to needs (rent, food, bills), 30% to wants (fun, shopping), and 20% to savings & debt repayment.',
        type: ''
    });

    if (state.expenses.length >= 5) {
        const ct = categoryTotals();
        const topCat = Object.entries(ct).sort((a, b) => b[1] - a[1])[0];
        if (topCat) {
            const meta = CATEGORY_META[topCat[0]];
            tips.push({
                icon: '🔍', title: 'Top Spending Category',
                text: `${meta.icon} ${meta.label} is your highest expense at ${formatCurrency(topCat[1])}. Look for ways to optimize this area.`,
                type: 'warning'
            });
        }
    }

    return tips;
}

// ===== HELPERS =====
function formatCurrency(n) {
    return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ===== EVENT HANDLERS =====

// Generate Savings Action Plan
document.getElementById('generatePlanBtn').addEventListener('click', () => {
    const input = document.getElementById('savingsTarget');
    const target = parseFloat(input.value);
    if (!target || target <= 0) {
        shakeElement(input);
        return;
    }
    renderActionPlan(target);
});
document.getElementById('savingsTarget').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('generatePlanBtn').click(); }
});

function renderActionPlan(targetSaving) {
    const result = document.getElementById('actionPlanResult');
    const ct = categoryTotals();
    const bt = bucketTotals();
    const spent = totalSpent();
    const currentSavings = bt.savings;

    // If no expenses logged
    if (state.expenses.length === 0 || spent === 0) {
        result.style.display = 'block';
        result.innerHTML = `
            <div class="action-plan-summary tough">
                <span class="plan-summary-icon">📝</span>
                <div class="plan-summary-text">
                    <h4>No Expenses Logged Yet</h4>
                    <p>Log your expenses first so we can analyze your spending and suggest where to cut back to save ${formatCurrency(targetSaving)} per month.</p>
                </div>
            </div>`;
        return;
    }

    // Already saving enough?
    const additionalNeeded = targetSaving - currentSavings;

    if (additionalNeeded <= 0) {
        result.style.display = 'block';
        result.innerHTML = `
            <div class="action-plan-summary feasible">
                <span class="plan-summary-icon">🎉</span>
                <div class="plan-summary-text">
                    <h4>You're Already Saving Enough!</h4>
                    <p>You've already saved ${formatCurrency(currentSavings)} this month, which exceeds your target of ${formatCurrency(targetSaving)}. Keep it up!</p>
                </div>
            </div>`;
        return;
    }

    // Build cut suggestions — prioritize wants, then excess needs
    const suggestions = [];
    let totalPotentialSavings = 0;

    // Category-specific cut advice
    const CUT_ADVICE = {
        dining: { cutPct: 0.60, tip: 'Cook at home more often. Meal prep on weekends to save on weekday dining.' },
        entertainment: { cutPct: 0.50, tip: 'Switch to free entertainment — parks, free events, or home movie nights.' },
        shopping: { cutPct: 0.70, tip: 'Use a wish list with a 48-hour waiting rule before non-essential purchases.' },
        subscriptions: { cutPct: 0.40, tip: 'Audit your subscriptions — cancel unused ones and share family plans.' },
        travel: { cutPct: 0.50, tip: 'Plan trips in advance for cheaper fares, or explore local getaways instead.' },
        groceries: { cutPct: 0.15, tip: 'Plan meals weekly, buy in bulk, switch to store brands, and avoid impulse buys.' },
        utilities: { cutPct: 0.10, tip: 'Turn off unused appliances, use LED bulbs, and optimize AC/heater usage.' },
        transport: { cutPct: 0.20, tip: 'Carpool, use public transit, or batch errands to save fuel costs.' },
        rent: { cutPct: 0.00, tip: 'Rent is usually fixed — consider a roommate or negotiate when renewing the lease.' },
        insurance: { cutPct: 0.05, tip: 'Compare insurance providers annually for better rates on the same coverage.' },
        healthcare: { cutPct: 0.05, tip: 'Use generic medicines and preventive care to reduce healthcare costs.' },
    };

    // Sort categories: wants first (easiest to cut), then needs
    const catEntries = Object.entries(ct)
        .filter(([cat]) => {
            const m = CATEGORY_META[cat];
            return m && m.bucket !== 'savings'; // don't suggest cutting savings
        })
        .sort((a, b) => {
            const bucketA = CATEGORY_META[a[0]].bucket;
            const bucketB = CATEGORY_META[b[0]].bucket;
            if (bucketA === 'wants' && bucketB !== 'wants') return -1;
            if (bucketA !== 'wants' && bucketB === 'wants') return 1;
            return b[1] - a[1]; // higher spend first within same bucket
        });

    let remaining = additionalNeeded;

    for (const [cat, amount] of catEntries) {
        if (remaining <= 0) break;

        const meta = CATEGORY_META[cat];
        const advice = CUT_ADVICE[cat] || { cutPct: 0.20, tip: 'Look for ways to reduce spending in this category.' };

        // How much can realistically be cut from this category
        let maxCut = Math.round(amount * advice.cutPct);
        if (maxCut <= 0) continue;

        // Only cut what we still need
        const actualCut = Math.min(maxCut, remaining);
        const cutPctOfCategory = ((actualCut / amount) * 100).toFixed(0);

        suggestions.push({
            category: cat,
            icon: meta.icon,
            label: meta.label,
            bucket: meta.bucket,
            currentSpend: amount,
            suggestedCut: actualCut,
            newSpend: amount - actualCut,
            cutPct: cutPctOfCategory,
            tip: advice.tip,
        });

        totalPotentialSavings += actualCut;
        remaining -= actualCut;
    }

    // Determine feasibility
    let summaryClass, summaryIcon, summaryTitle, summaryText;

    if (remaining <= 0) {
        summaryClass = 'feasible';
        summaryIcon = '✅';
        summaryTitle = 'This Goal is Achievable!';
        summaryText = `By following the ${suggestions.length} step${suggestions.length > 1 ? 's' : ''} below, you can free up ${formatCurrency(totalPotentialSavings)} per month to reach your ${formatCurrency(targetSaving)} savings target.`;
    } else if (totalPotentialSavings >= additionalNeeded * 0.5) {
        summaryClass = 'tough';
        summaryIcon = '⚠️';
        summaryTitle = 'Partially Achievable — Requires Discipline';
        summaryText = `We found ${formatCurrency(totalPotentialSavings)} in potential cuts, but you still need ${formatCurrency(remaining)} more. Consider increasing income or adjusting the target.`;
    } else {
        summaryClass = 'impossible';
        summaryIcon = '🚫';
        summaryTitle = 'This Target Needs a Bigger Change';
        summaryText = `Your current spending only allows ${formatCurrency(totalPotentialSavings)} in cuts — short by ${formatCurrency(remaining)}. Try a smaller target or look for ways to boost income.`;
    }

    // Render
    let html = `
        <div class="action-plan-summary ${summaryClass}">
            <span class="plan-summary-icon">${summaryIcon}</span>
            <div class="plan-summary-text">
                <h4>${summaryTitle}</h4>
                <p>${summaryText}</p>
            </div>
        </div>`;

    if (suggestions.length > 0) {
        html += `<div class="action-plan-steps-title">Here's your step-by-step plan</div>`;
        html += `<div class="action-steps-list">`;

        suggestions.forEach((s, i) => {
            const stepClass = s.bucket === 'wants' ? 'cut-wants' : 'cut-needs';
            html += `
            <div class="action-step ${stepClass}">
                <div class="step-number">${i + 1}</div>
                <div class="step-content">
                    <div class="step-category">${s.icon} Cut ${s.label} by ${s.cutPct}%</div>
                    <div class="step-detail">${s.tip}<br>Currently: ${formatCurrency(s.currentSpend)} → Reduce to: ${formatCurrency(s.newSpend)}</div>
                </div>
                <span class="step-saving">+${formatCurrency(s.suggestedCut)}</span>
            </div>`;
        });

        html += `</div>`;

        html += `
        <div class="action-plan-total">
            <span>Total potential monthly savings from cuts</span>
            <strong>+${formatCurrency(totalPotentialSavings)}</strong>
        </div>`;

        if (currentSavings > 0) {
            html += `
            <div class="action-plan-total" style="margin-top:8px; background:rgba(16,185,129,0.08); border-color:rgba(16,185,129,0.2);">
                <span>Already saving this month</span>
                <strong>+${formatCurrency(currentSavings)}</strong>
            </div>`;
        }
    }

    result.style.display = 'block';
    result.innerHTML = html;
}

// Set Income
document.getElementById('setIncomeBtn').addEventListener('click', () => {
    const input = document.getElementById('monthlyIncome');
    const val = parseFloat(input.value);
    if (!val || val <= 0) {
        shakeElement(input);
        return;
    }
    state.income = val;
    saveState();
    render();
});

// Also allow Enter key for income
document.getElementById('monthlyIncome').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('setIncomeBtn').click();
    }
});

// Add Expense
document.getElementById('expenseForm').addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('expName').value.trim();
    const amount = parseFloat(document.getElementById('expAmount').value);
    const category = document.getElementById('expCategory').value;
    const date = document.getElementById('expDate').value;

    if (!name || !amount || amount <= 0 || !category || !date) return;

    state.expenses.push({
        id: generateId(),
        name,
        amount,
        category,
        date,
    });

    saveState();
    render();
    e.target.reset();

    // Set date default again
    document.getElementById('expDate').value = todayString();
});

// Delete Expense
function deleteExpense(id) {
    state.expenses = state.expenses.filter(e => e.id !== id);
    saveState();
    render();
}

// Set Savings Goal
document.getElementById('setGoalBtn').addEventListener('click', () => {
    const name = document.getElementById('goalName').value.trim();
    const target = parseFloat(document.getElementById('goalTarget').value);

    if (!name || !target || target <= 0) {
        if (!name) shakeElement(document.getElementById('goalName'));
        if (!target || target <= 0) shakeElement(document.getElementById('goalTarget'));
        return;
    }

    state.goal = { name, target };
    saveState();
    render();
});

// Reset All
document.getElementById('resetAllBtn').addEventListener('click', () => {
    if (confirm('Are you sure you want to reset all your data? This cannot be undone.')) {
        state = defaultState();
        saveState();
        document.getElementById('monthlyIncome').value = '';
        document.getElementById('goalName').value = '';
        document.getElementById('goalTarget').value = '';
        render();
    }
});

// Smooth scroll for nav links
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', function (e) {
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        this.classList.add('active');
    });
});

// Shake animation helper
function shakeElement(el) {
    el.style.animation = 'none';
    el.offsetHeight; // trigger reflow
    el.style.animation = 'shake 0.4s ease';
    setTimeout(() => el.style.animation = '', 400);
}

// Add shake keyframes dynamically
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
@keyframes shake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-6px); }
    40% { transform: translateX(6px); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
}`;
document.head.appendChild(shakeStyle);

// ===== INIT =====
function todayString() {
    const d = new Date();
    return d.toISOString().split('T')[0];
}

function init() {
    // Set default date
    document.getElementById('expDate').value = todayString();

    // Restore income input display
    if (state.income > 0) {
        document.getElementById('monthlyIncome').value = state.income;
    }

    // Restore goal inputs
    if (state.goal.name) {
        document.getElementById('goalName').value = state.goal.name;
    }
    if (state.goal.target) {
        document.getElementById('goalTarget').value = state.goal.target;
    }

    render();
}

init();
