const fs = require('fs');
const path = 'src/app/profile/page.tsx';
let content = fs.readFileSync(path, 'utf8');

// Replace Projects list with empty state check
const oldProjectsBlock = `          <div className="space-y-3">
            {profile.projects.map((proj, idx) => (`;

const newProjectsBlock = `          {profile.projects.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs space-y-2">
              <p>No flagship projects added yet.</p>
              <button
                type="button"
                onClick={addProject}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs hover:bg-emerald-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Your First Project
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.projects.map((proj, idx) => (`;

if (content.includes(oldProjectsBlock)) {
  content = content.replace(oldProjectsBlock, newProjectsBlock);
  // Also close the ternary after projects
  const oldProjectsEnd = `              </div>
            ))}
          </div>
        </div>

        {/* Section 5: Internship & Experience */}`;

  const newProjectsEnd = `              </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 5: Internship & Experience */}`;

  if (content.includes(oldProjectsEnd)) {
    content = content.replace(oldProjectsEnd, newProjectsEnd);
  }
}

// Replace Experience list with empty state check
const oldExpBlock = `          <div className="space-y-3">
            {profile.experience.map((exp, idx) => (`;

const newExpBlock = `          {profile.experience.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs space-y-2">
              <p>No internships or work experience added yet.</p>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs hover:bg-emerald-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Add Your First Experience
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {profile.experience.map((exp, idx) => (`;

if (content.includes(oldExpBlock)) {
  content = content.replace(oldExpBlock, newExpBlock);
  const oldExpEnd = `              </div>
            ))}
          </div>
        </div>

        {/* Section 6: Career Goals */}`;

  const newExpEnd = `              </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 6: Career Goals */}`;

  if (content.includes(oldExpEnd)) {
    content = content.replace(oldExpEnd, newExpEnd);
  }
}

// Add placeholders for career goals
content = content.replace(
  'value={profile.careerGoals.targetJobRole || ""}',
  'value={profile.careerGoals.targetJobRole || ""} placeholder="e.g. Software Development Engineer I (SDE-1)"'
);
content = content.replace(
  'value={profile.careerGoals.preferredWorkLocation || ""}',
  'value={profile.careerGoals.preferredWorkLocation || ""} placeholder="e.g. Bengaluru / Hyderabad / Remote"'
);

fs.writeFileSync(path, content, 'utf8');
console.log('Profile empty states updated successfully.');
