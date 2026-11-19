import { Briefcase, Edit2, Search, Trash2, UserCheck, X } from 'lucide-react';
import type { Employee } from '../../types';

type DialogContext = Record<string, any> & { employees: Employee[] };

export default function ProjectCoreDialogs({ context }: { context: Record<string, any> }) {
  const { employees, isCreateProjOpen, setIsCreateProjOpen, isEditProjOpen, setIsEditProjOpen, newProjName, setNewProjName, newProjDesc, setNewProjDesc, newProjStart, setNewProjStart, newProjEnd, setNewProjEnd, newProjStatus, setNewProjStatus, newProjColor, setNewProjColor, editProjName, setEditProjName, editProjDesc, setEditProjDesc, editProjManager, setEditProjManager, managerSearch, setManagerSearch, editProjStart, setEditProjStart, editProjEnd, setEditProjEnd, editProjStatus, setEditProjStatus, editProjColor, setEditProjColor, activeProject, assigneeSearch, setAssigneeSearch, projectAssigneeId, setProjectAssigneeId, handleCreateProject, handleUpdateProject, handleDeleteProject } = context as DialogContext;
  return (
    <>
      {/* CREATE NEW PROJECT DIALOG */}
      {isCreateProjOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-md w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-teal-850" />
                <span>Initiate Project Workspace</span>
              </h3>
              <button 
                onClick={() => setIsCreateProjOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Project Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aero Portal Gateway"
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description Summary</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe the goals and deliverables..."
                  value={newProjDesc}
                  onChange={(e) => setNewProjDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Assignee</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder={projectAssigneeId ? employees.find(e => e.id === projectAssigneeId) ? `${employees.find(e => e.id === projectAssigneeId)!.firstName} ${employees.find(e => e.id === projectAssigneeId)!.lastName}` : 'Search assignee...' : 'Search assignee... (optional)'}
                      value={assigneeSearch}
                      onChange={(e) => { setAssigneeSearch(e.target.value); if (projectAssigneeId) setProjectAssigneeId(''); }}
                      onFocus={() => setAssigneeSearch('')}
                      className="w-full bg-slate-50 border border-slate-150 pl-9 pr-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500"
                    />
                    {projectAssigneeId && (
                      <button
                        onClick={() => { setProjectAssigneeId(''); setAssigneeSearch(''); }}
                        className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {assigneeSearch && (
                    <div className="mt-1 max-h-40 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50">
                      {employees
                        .filter(e => {
                          const query = assigneeSearch.toLowerCase();
                          const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
                          return fullName.includes(query) || e.email.toLowerCase().includes(query);
                        })
                        .slice(0, 8)
                        .map(emp => (
                          <button
                            key={emp.id}
                            onClick={() => { setProjectAssigneeId(emp.id); setAssigneeSearch(''); }}
                            className="w-full text-left px-3 py-2 hover:bg-teal-50 transition flex items-center gap-2.5 cursor-pointer"
                          >
                            <div className="h-6 w-6 shrink-0 rounded-lg bg-teal-50 text-teal-800 font-extrabold flex items-center justify-center text-[9px]">
                              {emp.firstName[0]}{emp.lastName[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-slate-800 truncate">{emp.firstName} {emp.lastName}</p>
                              <p className="text-[9px] text-slate-400 truncate">{emp.designation}</p>
                            </div>
                          </button>
                        ))}
                      {employees.filter(e => {
                        const query = assigneeSearch.toLowerCase();
                        const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
                        return fullName.includes(query) || e.email.toLowerCase().includes(query);
                      }).length === 0 && (
                        <div className="text-center py-3 text-slate-400 text-[10px] font-semibold">No users found</div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Status</label>
                  <select
                    value={newProjStatus}
                    onChange={(e) => setNewProjStatus(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="Blocked">Blocked</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Start Date</label>
                  <input
                    type="date"
                    required
                    value={newProjStart}
                    onChange={(e) => setNewProjStart(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">End Date</label>
                  <input
                    type="date"
                    required
                    value={newProjEnd}
                    onChange={(e) => setNewProjEnd(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Theme Color Accent</label>
                <div className="flex gap-3 pt-1">
                  {[
                    { bg: 'bg-indigo-500', name: 'Indigo' },
                    { bg: 'bg-emerald-500', name: 'Emerald' },
                    { bg: 'bg-amber-500', name: 'Amber' },
                    { bg: 'bg-rose-500', name: 'Rose' },
                    { bg: 'bg-teal-500', name: 'Teal' }
                  ].map(c => (
                    <button
                      key={c.bg}
                      type="button"
                      onClick={() => setNewProjColor(c.bg)}
                      className={`h-6 w-6 rounded-full transition shrink-0 cursor-pointer ${c.bg} ${
                        newProjColor === c.bg ? 'ring-2 ring-teal-850 ring-offset-2 scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsCreateProjOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Create Project
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* EDIT EXISTING PROJECT DIALOG */}
      {isEditProjOpen && activeProject && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-md w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-teal-850" />
                <span>Edit Project Workspace</span>
              </h3>
              <button 
                onClick={() => setIsEditProjOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateProject} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Project Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aero Portal Gateway"
                  value={editProjName}
                  onChange={(e) => setEditProjName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description Summary</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe the goals and deliverables..."
                  value={editProjDesc}
                  onChange={(e) => setEditProjDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Project Manager / Coordinator</label>
                <div className="relative">
                  <UserCheck className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder={editProjManager ? editProjManager : 'Search project manager...'}
                    value={managerSearch}
                    onChange={(e) => setManagerSearch(e.target.value)}
                    onFocus={() => setManagerSearch('')}
                    className="w-full bg-slate-50 border border-slate-150 pl-9 pr-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500"
                  />
                  {editProjManager && !managerSearch && (
                    <button
                      onClick={() => setEditProjManager('')}
                      className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {managerSearch && (
                  <div className="mt-1 max-h-40 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50">
                    {employees
                      .filter(e => {
                        const query = managerSearch.toLowerCase();
                        const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
                        return fullName.includes(query) || e.email.toLowerCase().includes(query);
                      })
                      .slice(0, 8)
                      .map(emp => (
                        <button
                          key={emp.id}
                          onClick={() => { setEditProjManager(`${emp.firstName} ${emp.lastName}`); setManagerSearch(''); }}
                          className="w-full text-left px-3 py-2 hover:bg-teal-50 transition flex items-center gap-2.5 cursor-pointer"
                        >
                          <div className="h-6 w-6 shrink-0 rounded-lg bg-teal-50 text-teal-800 font-extrabold flex items-center justify-center text-[9px]">
                            {emp.firstName[0]}{emp.lastName[0]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold text-slate-800 truncate">{emp.firstName} {emp.lastName}</p>
                            <p className="text-[9px] text-slate-400 truncate">{emp.designation}</p>
                          </div>
                        </button>
                      ))}
                    {employees.filter(e => {
                      const query = managerSearch.toLowerCase();
                      const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
                      return fullName.includes(query) || e.email.toLowerCase().includes(query);
                    }).length === 0 && (
                      <div className="text-center py-3 text-slate-400 text-[10px] font-semibold">No users found</div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Assignee</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder={projectAssigneeId ? employees.find(e => e.id === projectAssigneeId) ? `${employees.find(e => e.id === projectAssigneeId)!.firstName} ${employees.find(e => e.id === projectAssigneeId)!.lastName}` : 'Search assignee...' : 'Search assignee... (optional)'}
                      value={assigneeSearch}
                      onChange={(e) => { setAssigneeSearch(e.target.value); if (projectAssigneeId) setProjectAssigneeId(''); }}
                      onFocus={() => setAssigneeSearch('')}
                      className="w-full bg-slate-50 border border-slate-150 pl-9 pr-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-teal-500"
                    />
                    {projectAssigneeId && (
                      <button
                        onClick={() => { setProjectAssigneeId(''); setAssigneeSearch(''); }}
                        className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {assigneeSearch && (
                    <div className="mt-1 max-h-40 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50">
                      {employees
                        .filter(e => {
                          const query = assigneeSearch.toLowerCase();
                          const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
                          return fullName.includes(query) || e.email.toLowerCase().includes(query);
                        })
                        .slice(0, 8)
                        .map(emp => (
                          <button
                            key={emp.id}
                            onClick={() => { setProjectAssigneeId(emp.id); setAssigneeSearch(''); }}
                            className="w-full text-left px-3 py-2 hover:bg-teal-50 transition flex items-center gap-2.5 cursor-pointer"
                          >
                            <div className="h-6 w-6 shrink-0 rounded-lg bg-teal-50 text-teal-800 font-extrabold flex items-center justify-center text-[9px]">
                              {emp.firstName[0]}{emp.lastName[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-slate-800 truncate">{emp.firstName} {emp.lastName}</p>
                              <p className="text-[9px] text-slate-400 truncate">{emp.designation}</p>
                            </div>
                          </button>
                        ))}
                      {employees.filter(e => {
                        const query = assigneeSearch.toLowerCase();
                        const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
                        return fullName.includes(query) || e.email.toLowerCase().includes(query);
                      }).length === 0 && (
                        <div className="text-center py-3 text-slate-400 text-[10px] font-semibold">No users found</div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Status</label>
                  <select
                    value={editProjStatus}
                    onChange={(e) => setEditProjStatus(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Planning">Planning</option>
                    <option value="Active">Active</option>
                    <option value="Blocked">Blocked</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Start Date</label>
                  <input
                    type="date"
                    required
                    value={editProjStart}
                    onChange={(e) => setEditProjStart(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">End Date</label>
                  <input
                    type="date"
                    required
                    value={editProjEnd}
                    onChange={(e) => setEditProjEnd(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Theme Color Accent</label>
                <div className="flex gap-3 pt-1">
                  {[
                    { bg: 'bg-indigo-500', name: 'Indigo' },
                    { bg: 'bg-emerald-500', name: 'Emerald' },
                    { bg: 'bg-amber-500', name: 'Amber' },
                    { bg: 'bg-rose-500', name: 'Rose' },
                    { bg: 'bg-teal-500', name: 'Teal' }
                  ].map(c => (
                    <button
                      key={c.bg}
                      type="button"
                      onClick={() => setEditProjColor(c.bg)}
                      className={`h-6 w-6 rounded-full transition shrink-0 cursor-pointer ${c.bg} ${
                        editProjColor === c.bg ? 'ring-2 ring-teal-850 ring-offset-2 scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    void handleDeleteProject(activeProject?.id).then((removed: boolean) => {
                      if (removed) setIsEditProjOpen(false);
                    });
                  }}
                  className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-100 rounded-xl text-xs font-bold text-rose-700 transition cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsEditProjOpen(false)}
                    className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>
      )}


    </>
  );
}

