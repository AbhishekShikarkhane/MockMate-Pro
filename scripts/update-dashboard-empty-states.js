const fs = require('fs');
const path = 'src/app/dashboard/page.tsx';
let content = fs.readFileSync(path, 'utf8');

// Replace tasks list
const oldTaskBlock = `            {/* Task list with real toggle */}
            <div className="space-y-2.5">
              {todayActivities.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No tasks scheduled for today.</p>
              ) : (`;

const newTaskBlock = `            {/* Task list with real toggle */}
            <div className="space-y-2.5">
              {!activePlan ? (
                <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs space-y-2">
                  <p>No active preparation roadmap yet.</p>
                  <Link
                    href="/preparation-plans"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs hover:bg-emerald-100 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create Your First Plan
                  </Link>
                </div>
              ) : todayActivities.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No tasks scheduled for today.</p>
              ) : (`;

if (content.includes(oldTaskBlock)) {
  content = content.replace(oldTaskBlock, newTaskBlock);
} else {
  console.log('Warning: oldTaskBlock not found');
}

// Replace chart with empty state
const oldChartStart = `            {/* Recharts Area Chart */}
            <div className="h-56 w-full pt-2">`;

const newChartStart = `            {/* Recharts Area Chart or Empty State */}
            {!analytics || analytics.completedInterviews === 0 ? (
              <div className="h-56 w-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 rounded-xl space-y-2 text-xs text-slate-400">
                <TrendingUp className="w-8 h-8 text-slate-300" />
                <p className="font-semibold text-slate-600">No interview sessions recorded yet</p>
                <p className="max-w-xs text-slate-400 text-[11px]">
                  Complete your first technical mock interview or practice question to see your weekly performance trajectory.
                </p>
                <Link
                  href="/practice"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 transition-colors shadow-2xs"
                >
                  Start First Practice Session →
                </Link>
              </div>
            ) : (
              <div className="h-56 w-full pt-2">`;

if (content.includes(oldChartStart)) {
  content = content.replace(oldChartStart, newChartStart);

  const oldChartEnd = `                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>`;

  const newChartEnd = `                </AreaChart>
              </ResponsiveContainer>
            </div>
            )}
          </div>`;

  if (content.includes(oldChartEnd)) {
    content = content.replace(oldChartEnd, newChartEnd);
  } else {
    console.log('Warning: oldChartEnd not found');
  }
} else {
  console.log('Warning: oldChartStart not found');
}

fs.writeFileSync(path, content, 'utf8');
console.log('Dashboard empty states updated successfully.');
