/**
 * telegram_settings.js — Settings page interactions
 * Handles bot config, target management, and scheduler settings.
 */
(function () {
    'use strict';

    const API = '/telegram/api';

    // ── Init ──────────────────────────────────────────────────────
    document.addEventListener('DOMContentLoaded', () => {
        // Populate hour dropdown
        const hourSel = document.getElementById('tgPostHour');
        for (let h = 0; h < 24; h++) {
            const o = document.createElement('option');
            o.value = h;
            o.textContent = h.toString().padStart(2, '0');
            hourSel.appendChild(o);
        }

        loadConfig();
        loadTargets();
        loadSchedulerStatus();

        // Bot config
        document.getElementById('tgSaveConfigBtn').addEventListener('click', saveConfig);
        document.getElementById('tgTestConnBtn').addEventListener('click', testConnection);

        // Targets
        document.getElementById('tgAddTargetBtn').addEventListener('click', addTarget);

        // Scheduler
        document.getElementById('tgSaveSchedulerBtn').addEventListener('click', saveSchedulerSettings);
        document.getElementById('tgRunNowBtn').addEventListener('click', triggerManualRun);
        document.getElementById('tgSchedulerEnabled').addEventListener('change', (e) => {
            document.getElementById('tgSchedulerLabel').textContent = e.target.checked ? 'Scheduler Enabled' : 'Scheduler Disabled';
        });
    });

    // ═══════════════════════════════════════════════════════════════
    //  BOT CONFIG
    // ═══════════════════════════════════════════════════════════════
    async function loadConfig() {
        try {
            const r = await fetch(`${API}/config`);
            const d = await r.json();
            const cfg = d.config;
            if (cfg) {
                document.getElementById('tgBotName').value = cfg.bot_name || '';
                document.getElementById('tgTokenEnvKey').textContent = cfg.bot_token_env_key || 'TELEGRAM_BOT_TOKEN';
                const ts = document.getElementById('tgTokenStatus');
                if (cfg.token_set) {
                    ts.textContent = 'Set ✓';
                    ts.className = 'tg-token-status set';
                } else {
                    ts.textContent = 'Not Set ✗';
                    ts.className = 'tg-token-status not-set';
                }
            }
        } catch (e) { console.error('Config error', e); }
    }

    async function saveConfig() {
        const name = document.getElementById('tgBotName').value.trim();
        if (!name) { window.showToast('Bot name required', 'warning'); return; }

        try {
            const r = await fetch(`${API}/config`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bot_name: name }),
            });
            const d = await r.json();
            window.showToast('Configuration saved', 'success');
        } catch (e) { window.showToast('Save failed', 'error'); }
    }

    async function testConnection() {
        const btn = document.getElementById('tgTestConnBtn');
        const result = document.getElementById('tgTestResult');
        btn.disabled = true;
        result.textContent = 'Testing…';
        result.style.color = 'var(--text-muted)';

        try {
            const r = await fetch(`${API}/config/test`, { method: 'POST' });
            const d = await r.json();
            if (d.valid) {
                result.textContent = `✅ Connected: @${d.bot_username}`;
                result.style.color = 'var(--success)';
            } else {
                result.textContent = `❌ ${d.error || 'Connection failed'}`;
                result.style.color = 'var(--danger)';
            }
        } catch (e) {
            result.textContent = '❌ Connection failed';
            result.style.color = 'var(--danger)';
        } finally { btn.disabled = false; }
    }

    // ═══════════════════════════════════════════════════════════════
    //  TARGET MANAGEMENT
    // ═══════════════════════════════════════════════════════════════
    async function loadTargets() {
        try {
            const r = await fetch(`${API}/targets`);
            const d = await r.json();
            renderTargets(d.targets || []);
        } catch (e) { console.error('Targets error', e); }
    }

    function renderTargets(targets) {
        const tbody = document.getElementById('tgTargetBody');
        if (!targets.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="tg-empty-state"><div class="tg-empty-icon"><span class="material-symbols-rounded">forum</span></div><div class="tg-empty-title">No targets configured</div><div class="tg-empty-desc">Add a channel or group below.</div></td></tr>';
            return;
        }

        tbody.innerHTML = targets.map(t => {
            const vLevel = t.verification_status || 0;
            const vLabels = ['Unverified', 'Token OK', 'Access OK', 'Fully Verified ✓'];
            const vClasses = ['level-0', 'level-1', 'level-2', 'level-3'];
            const lastVerified = t.last_verified_at ? new Date(t.last_verified_at).toLocaleDateString() : 'Never';

            return `<tr>
                <td style="font-family:monospace;font-size:12px;">${t.chat_id}</td>
                <td>${t.chat_title || '—'}</td>
                <td>${t.chat_type || '—'}</td>
                <td><span class="tg-verification-level ${vClasses[vLevel]}">${vLabels[vLevel]}</span></td>
                <td style="font-size:12px;">${lastVerified}</td>
                <td>
                    <div class="tg-target-actions">
                        <button class="tg-btn-icon" title="Verify" onclick="window._verifyTarget(${t.id})">
                            <span class="material-symbols-rounded" style="font-size:16px;">verified</span>
                        </button>
                        <button class="tg-btn-icon danger" title="Delete" onclick="window._deleteTarget(${t.id})">
                            <span class="material-symbols-rounded" style="font-size:16px;">delete</span>
                        </button>
                    </div>
                </td>
            </tr>`;
        }).join('');
    }

    async function addTarget() {
        const chatId = document.getElementById('tgNewChatId').value.trim();
        const title = document.getElementById('tgNewChatTitle').value.trim();
        if (!chatId) { window.showToast('Chat ID required', 'warning'); return; }

        try {
            const r = await fetch(`${API}/targets`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: chatId, chat_title: title }),
            });
            const d = await r.json();
            if (d.error) { window.showToast(d.error, 'error'); return; }
            window.showToast('Target added', 'success');
            document.getElementById('tgNewChatId').value = '';
            document.getElementById('tgNewChatTitle').value = '';
            loadTargets();
        } catch (e) { window.showToast('Failed to add target', 'error'); }
    }

    window._deleteTarget = async function (id) {
        try {
            const r = await fetch(`${API}/targets/${id}`, { method: 'DELETE' });
            const d = await r.json();
            if (d.ok) { window.showToast('Target removed', 'info'); loadTargets(); }
            else { window.showToast(d.error || 'Delete failed', 'error'); }
        } catch (e) { window.showToast('Delete failed', 'error'); }
    };

    window._verifyTarget = async function (id) {
        window.showToast('Verifying target… (this may take a few seconds)', 'info', 6000);
        try {
            const r = await fetch(`${API}/targets/${id}/verify`, { method: 'POST' });
            const d = await r.json();
            if (d.verification) {
                const v = d.verification;
                const level = v.verification_status;
                const msgs = ['Verification failed', 'Level 1: Token OK', 'Level 2: Access OK', 'Level 3: Fully Verified ✓'];
                const type = level >= 3 ? 'success' : level >= 1 ? 'warning' : 'error';
                window.showToast(msgs[level] || 'Unknown', type, 5000);
            }
            loadTargets();
        } catch (e) { window.showToast('Verification failed', 'error'); }
    };

    // ═══════════════════════════════════════════════════════════════
    //  SCHEDULER
    // ═══════════════════════════════════════════════════════════════
    async function loadSchedulerStatus() {
        try {
            const r = await fetch(`${API}/scheduler/status`);
            const d = await r.json();

            if (d.settings) {
                document.getElementById('tgSchedulerEnabled').checked = d.settings.is_enabled;
                document.getElementById('tgSchedulerLabel').textContent = d.settings.is_enabled ? 'Scheduler Enabled' : 'Scheduler Disabled';

                const pt = (d.settings.posting_time || '09:00').split(':');
                document.getElementById('tgPostHour').value = parseInt(pt[0]) || 9;
                // Snap minute to nearest option
                const mins = [0, 15, 30, 45];
                const rawMin = parseInt(pt[1]) || 0;
                const closest = mins.reduce((a, b) => Math.abs(b - rawMin) < Math.abs(a - rawMin) ? b : a);
                document.getElementById('tgPostMinute').value = closest;

                document.getElementById('tgQuestionsPerDay').value = d.settings.questions_per_day || 5;
                document.getElementById('tgTimezone').textContent = d.settings.timezone || 'Asia/Kolkata';
            }

            document.getElementById('tgLastRun').textContent = d.last_run ? new Date(d.last_run).toLocaleString() : 'Never';
            document.getElementById('tgNextRun').textContent = d.next_run ? new Date(d.next_run).toLocaleString() : 'Not scheduled';
        } catch (e) { console.error('Scheduler error', e); }
    }

    async function saveSchedulerSettings() {
        const hour = parseInt(document.getElementById('tgPostHour').value);
        const minute = parseInt(document.getElementById('tgPostMinute').value);
        const qpd = parseInt(document.getElementById('tgQuestionsPerDay').value);
        const enabled = document.getElementById('tgSchedulerEnabled').checked;

        if (qpd < 1 || qpd > 50) { window.showToast('Questions per day must be 1-50', 'warning'); return; }

        try {
            const r = await fetch(`${API}/scheduler/settings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ hour, minute, questions_per_day: qpd, enabled }),
            });
            const d = await r.json();
            window.showToast('Scheduler settings saved', 'success');
            loadSchedulerStatus();
        } catch (e) { window.showToast('Save failed', 'error'); }
    }

    async function triggerManualRun() {
        const btn = document.getElementById('tgRunNowBtn');
        btn.disabled = true;
        try {
            const r = await fetch(`${API}/scheduler/run-now`, { method: 'POST' });
            const d = await r.json();
            window.showToast('Manual posting job started', 'success');
        } catch (e) { window.showToast('Failed to trigger run', 'error'); }
        finally { btn.disabled = false; }
    }
})();
