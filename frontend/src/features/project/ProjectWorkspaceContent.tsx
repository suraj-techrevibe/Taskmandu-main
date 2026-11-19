import { Plus, FileText, Eye, EyeOff, Trash2, Download, Calendar, Settings, CheckCircle2, Edit2, UserCheck } from 'lucide-react';
import ProjectTaskListSection from './ProjectTaskListSection';
import ProjectReviewsSection from './ProjectReviewsSection';
import ProjectTaskManagementSection from './ProjectTaskManagementSection';
import type { ProjectMember, Task } from '../../types';
import type { ProjectDocument, SharedVariable } from './projectTypes';
type ProjectWorkspaceContext = Record<string, any>;
export default function ProjectWorkspaceContent({ context }: { context: ProjectWorkspaceContext }) {
  const { employees, currentUserId, currentEmployeeId, navigate, UPLOADS_BASE_URL, workspaceTab, setIsEditProjOpen, setIsAddDocOpen, setIsAddVarOpen, setEditProjName, setEditProjDesc, setEditProjManager, setManagerSearch, setEditProjStart, setEditProjEnd, setEditProjStatus, setEditProjColor, setEditingVariable, setIsEditVarOpen, setEditVarKey, setEditVarVal, setEditVarSecret, setEditVarType, setEditVarDesc, visibleSecrets, activeProject, setIsInviteOpen, isAdminRole, canReviewTasks, canFilterTasksByMember, handleDeleteProject, handleDeleteDocument, handleOpenEditDoc, handleDeleteVariable, handleToggleSecretMask, handleSubmitTaskReview, handleReviewTask, handleRemoveMember } = context;
  return (<>

            <div className="p-6 flex-1 text-left flex flex-col">
              
              {/* TAB 1: BASIC DETAILS */}
              {workspaceTab === 'details' && (
                <div className="flex-1 flex flex-col animate-fadeIn">
                  
                  <div className="space-y-6">
                  {/* Summary card */}
                  <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-5 space-y-3">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider block">Description</h4>
                    <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                      {activeProject.description}
                    </p>
                  </div>

                  {/* Metadata and progress details */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    <div className="bg-slate-50/30 border border-slate-100 p-4 rounded-xl space-y-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase block">Project Timeline</span>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="w-4 h-4 text-teal-800" />
                        <span className="text-xs font-extrabold text-slate-950">
                          {activeProject.startDate} to {activeProject.endDate}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50/30 border border-slate-100 p-4 rounded-xl space-y-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase block">PM / Coordinator</span>
                      <div className="flex items-center gap-2 mt-1">
                        <UserCheck className="w-4 h-4 text-teal-800" />
                        <span className="text-xs font-extrabold text-slate-950">
                          {activeProject.manager}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50/30 border border-slate-100 p-4 rounded-xl space-y-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase block">Deliverables Status</span>
                      <div className="flex items-center gap-2 mt-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-extrabold text-slate-950">
                          {activeProject.tasks.filter((task: Task) => task.status === 'Completed').length} Completed Tasks
                        </span>
                      </div>
                    </div>
                  </div>
                  </div>

                  {/* Project Controls Panel */}
                  {isAdminRole && (
                    <div className="mt-auto pt-6">
                    <div className="border border-slate-150 rounded-2xl p-5 space-y-4 bg-slate-50/10">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight flex items-center gap-1.5">
                            <Settings className="w-4 h-4 text-teal-800" />
                            <span>Administrative Workspace Controls (CRUD)</span>
                          </h4>
                          <p className="text-[10px] text-slate-500 font-semibold mt-1">
                            Directly modify basic parameters, update coordinator assignment, adjust timeline boundaries, or permanently delete the workspace.
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            onClick={() => {
                              setEditProjName(activeProject.name);
                              setEditProjDesc(activeProject.description);
                              setEditProjManager(activeProject.manager);
                              setEditProjStart(activeProject.startDate);
                              setEditProjEnd(activeProject.endDate);
                              setEditProjStatus(activeProject.status);
                              setEditProjColor(activeProject.color);
                              setManagerSearch('');
                              setIsEditProjOpen(true);
                            }}
                            className="px-3.5 py-2 bg-teal-800 hover:bg-teal-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-teal-900/15 cursor-pointer transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit Project</span>
                          </button>

                          <button
                            onClick={() => handleDeleteProject(activeProject?.id)}
                            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-rose-900/15 cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Project</span>
                          </button>
                        </div>
                      </div>
                    </div>
                    </div>
                  )}

                </div>
              )}

              {/* TAB 2: DOCUMENTS */}
              {workspaceTab === 'documents' && (
                <div className="space-y-4 animate-fadeIn">
                  
                  {/* Documents action header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 uppercase">Project Reference Files</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Secure attachment storage for engineering and spec files.</p>
                    </div>

                    <button
                      onClick={() => setIsAddDocOpen(true)}
                      className="px-3 py-1.5 bg-teal-850 hover:bg-teal-750 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Upload File</span>
                    </button>
                  </div>

                  {/* Document Rows */}
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {activeProject.documents.map((doc: ProjectDocument) => (
                      <div 
                        key={doc.id}
                        className="p-3.5 bg-slate-50/30 hover:bg-slate-50 border border-slate-100/80 rounded-xl flex items-center justify-between gap-4 transition"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="h-8 w-8 bg-teal-50 text-teal-800 rounded-lg flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          
                          <div className="min-w-0">
                            <h5 className="font-extrabold text-xs text-slate-900 truncate">{doc.name}</h5>
                            <p className="text-[10px] text-slate-500 font-semibold line-clamp-1 mt-0.5">
                              {doc.description || 'No description supplied.'}
                            </p>
                            <p className="text-[9px] text-slate-400 font-semibold mt-0.5">
                              Size: {doc.size} • Uploaded by {doc.uploadedBy} on {new Date(doc.uploadedAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {doc.filePath ? (
                            <a
                              href={`${UPLOADS_BASE_URL}/${doc.filePath}`}
                              download={doc.name}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 hover:bg-white text-slate-500 hover:text-slate-900 border border-transparent hover:border-slate-150 rounded-lg transition shrink-0 cursor-pointer"
                              title="Download reference"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <button
                              onClick={() => alert(`Legacy reference: ${doc.name}. Re-upload the file to enable downloads.`)}
                              className="p-1.5 hover:bg-white text-slate-500 hover:text-slate-900 border border-transparent hover:border-slate-150 rounded-lg transition shrink-0 cursor-pointer"
                              title="Download reference"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenEditDoc(doc)}
                            className="p-1.5 hover:bg-white text-slate-500 hover:text-teal-800 border border-transparent hover:border-slate-150 rounded-lg transition shrink-0 cursor-pointer"
                            title="Edit document"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteDocument(doc.id)}
                            className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-transparent hover:border-rose-150 rounded-lg transition shrink-0 cursor-pointer"
                            title="Remove file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {activeProject.documents.length === 0 && (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-slate-400 text-xs font-semibold">No documents have been uploaded to this project yet.</p>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* TAB 3: SHARED VARIABLES */}
              {workspaceTab === 'secrets' && (
                <div className="space-y-4 animate-fadeIn">
                  
                  {/* Variables action header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 uppercase">Configuration Keys & Server Credentials</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Store sensitive env keys, server access parameters, or database ports safely.</p>
                    </div>

                    <button
                      onClick={() => setIsAddVarOpen(true)}
                      className="px-3 py-1.5 bg-teal-850 hover:bg-teal-750 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Variable</span>
                    </button>
                  </div>

                  {/* Variables rows */}
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {activeProject.sharedVariables.map((v: SharedVariable) => {
                      const isRevealed = !!visibleSecrets[v.id];
                      return (
                        <div 
                          key={v.id}
                          className="p-4 bg-slate-50/40 hover:bg-slate-50 border border-slate-150/70 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 transition"
                        >
                          <div className="space-y-1 text-left min-w-0 md:flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-xs text-slate-900 font-mono tracking-tight bg-slate-100 px-2 py-0.5 rounded">
                                {v.key}
                              </span>
                              <span className={`text-[8px] px-2 py-0.2 rounded font-black uppercase ${
                                v.isSecret ? 'bg-rose-50 text-rose-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {v.isSecret ? 'Secret / Key' : v.type}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 font-semibold line-clamp-1">
                              {v.description || 'No description provided.'}
                            </p>
                            <p className="text-[9px] text-slate-400 font-bold">
                              Modified by {v.updatedBy} • {new Date(v.updatedAt).toLocaleDateString()}
                            </p>
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                            {/* Masked / Revealed Value with Rich Preview */}
                            <div className="bg-white/95 px-3 py-1.5 rounded-xl border border-slate-150 min-w-[200px] max-w-xs text-left shrink-0 overflow-hidden shadow-2xs">
                              {v.isSecret && !isRevealed ? (
                                <span className="font-mono text-xs font-black text-slate-400 block tracking-widest text-center py-1">
                                  •••••••••••••••••
                                </span>
                              ) : (
                                <div 
                                  className="text-[10px] text-slate-600 line-clamp-2 leading-normal overflow-hidden max-h-12 border-l-2 border-teal-850 pl-2 bg-slate-50/50 py-1 rounded"
                                  dangerouslySetInnerHTML={{ __html: v.value || '<i>(Empty document)</i>' }}
                                />
                              )}
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1.5 shrink-0 justify-end">
                              {v.isSecret && (
                                <button
                                  onClick={() => handleToggleSecretMask(v.id)}
                                  className="p-1.5 bg-white hover:bg-slate-100 text-slate-500 rounded-lg border border-slate-200 transition shrink-0 cursor-pointer"
                                  title={isRevealed ? 'Hide variable value' : 'Show variable value'}
                                >
                                  {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              )}

                              <button
                                onClick={() => {
                                  setEditingVariable(v);
                                  setEditVarKey(v.key);
                                  setEditVarVal(v.value);
                                  setEditVarType(v.type);
                                  setEditVarSecret(v.isSecret);
                                  setEditVarDesc(v.description);
                                  setIsEditVarOpen(true);
                                }}
                                className="p-1.5 bg-white hover:bg-slate-100 text-slate-500 hover:text-teal-850 rounded-lg border border-slate-200 transition shrink-0 cursor-pointer"
                                title="Edit Variable Document"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleDeleteVariable(v.id)}
                                className="p-1.5 bg-white hover:bg-rose-50 hover:border-rose-150 text-slate-400 hover:text-rose-600 rounded-lg border border-slate-200 transition shrink-0 cursor-pointer"
                                title="Remove variable"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                        </div>
                      );
                    })}

                    {activeProject.sharedVariables.length === 0 && (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-slate-400 text-xs font-semibold">No environment credentials or keys are registered under this project.</p>
                      </div>
                    )}
                  </div>

                </div>
              )}

              <ProjectTaskManagementSection context={context} />
              {/* TAB 5: REVIEWS */}
              {workspaceTab === 'task-list' && (
                <ProjectTaskListSection
                  project={activeProject}
                  employees={employees}
                  canFilterByMember={canFilterTasksByMember}
                  onOpenTask={(taskId) => navigate(`/projects/${activeProject?.id}/tasks/${taskId}`)}
                />
              )}

              {/* TAB 6: REVIEWS */}
              {workspaceTab === 'reviews' && (
                <ProjectReviewsSection
                  project={activeProject}
                  canReviewTasks={canReviewTasks}
                  currentUserId={currentUserId}
                  currentEmployeeId={currentEmployeeId}
                  onSubmitReview={(taskId) => void handleSubmitTaskReview(taskId)}
                  onReviewTask={(taskId, decision) => void handleReviewTask(taskId, decision)}
                />
              )}

              {/* TAB 7: MEMBERS */}
              {workspaceTab === 'members' && (
                <div className="space-y-4 animate-fadeIn">
                  
                  {/* Members action header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 uppercase">Project Members</h4>
                      <p className="text-[10px] text-slate-400 font-bold">Manage who has access to this project workspace.</p>
                    </div>

                    <button
                      onClick={() => setIsInviteOpen(true)}
                      className="px-3 py-1.5 bg-teal-850 hover:bg-teal-750 text-white rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Invite Member</span>
                    </button>
                  </div>

                  {/* Members List */}
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {(activeProject.members || []).map((member: ProjectMember) => (
                      <div 
                        key={member.id}
                        className="p-4 bg-slate-50/40 hover:bg-slate-50 border border-slate-150/70 rounded-xl flex items-center justify-between gap-4 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 bg-teal-50 text-teal-800 rounded-full flex items-center justify-center shrink-0 font-bold text-xs">
                            {member.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-extrabold text-xs text-slate-900 truncate">{member.name}</p>
                            <p className="text-[10px] text-slate-500 font-semibold truncate">{member.email}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[8px] px-2 py-0.5 rounded font-black uppercase ${
                            member.role === 'owner' ? 'bg-amber-50 text-amber-800' :
                            member.role === 'admin' ? 'bg-blue-50 text-blue-800' :
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {member.role}
                          </span>
                          {member.role !== 'owner' && (
                            <button
                              onClick={() => handleRemoveMember(member.id)}
                              className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded border border-transparent hover:border-rose-150 transition shrink-0 cursor-pointer"
                              title="Remove member"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {(!activeProject.members || activeProject.members.length === 0) && (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-slate-400 text-xs font-semibold">No members have been added to this project yet.</p>
                      </div>
                    )}
                  </div>

                </div>
              )}

            </div>
  </>);
}

