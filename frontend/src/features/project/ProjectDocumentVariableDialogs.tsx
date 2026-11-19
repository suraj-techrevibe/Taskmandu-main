import { Edit2, FileText, Key, Lock, Paperclip, Upload, X } from 'lucide-react';
import RichTextEditor from '../../components/RichTextEditor';

type DialogContext = Record<string, any>;

export default function ProjectDocumentVariableDialogs({ context }: { context: DialogContext }) {
  const { isAddDocOpen, setIsAddDocOpen, isAddVarOpen, setIsAddVarOpen, newDocName, setNewDocName, newDocFileName, newDocSize, newDocFile, newDocDesc, setNewDocDesc, isEditDocOpen, setIsEditDocOpen, editingDoc, setEditingDoc, editDocName, setEditDocName, editDocDesc, setEditDocDesc, newVarKey, setNewVarKey, newVarVal, setNewVarVal, editingVariable, setEditingVariable, isEditVarOpen, setIsEditVarOpen, editVarKey, setEditVarKey, editVarVal, setEditVarVal, editVarSecret, setEditVarSecret, editVarType, setEditVarType, editVarDesc, setEditVarDesc, activeProject, handleSelectDocFile, handleAddDocument, handleUpdateDocument, handleAddVariable, handleUpdateVariable } = context;
  return (
    <>
      {/* UPLOAD DOCUMENT DIALOG */}
      {isAddDocOpen && activeProject && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-sm w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-850" />
                <span>Upload Document Spec</span>
              </h3>
              <button 
                onClick={() => setIsAddDocOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDocument} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Attach File</label>
                <input
                  type="file"
                  id="doc-spec-file-input"
                  onChange={handleSelectDocFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => document.getElementById('doc-spec-file-input')?.click()}
                  className="w-full border border-dashed border-slate-300 rounded-xl p-4 text-center hover:bg-teal-50/40 hover:border-teal-300 transition cursor-pointer flex flex-col items-center gap-1"
                >
                  <Upload className="w-4 h-4 text-teal-800" />
                  <span className="text-xs font-bold text-slate-600">{newDocFile ? 'Click to replace the selected file' : 'Click to choose a file'}</span>
                  <span className="text-[9px] text-slate-400 font-semibold">PDF, DOCX, ZIP, PNG, etc. up to 20 MB</span>
                </button>
                {newDocFileName && (
                  <div className="flex items-center justify-between bg-teal-50 border border-teal-100 rounded-lg px-3 py-2">
                    <span className="text-xs font-bold text-teal-800 truncate flex items-center gap-1.5 min-w-0">
                      <Paperclip className="w-3 h-3 shrink-0" />
                      <span className="truncate">{newDocFileName}</span>
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 shrink-0 ml-2">{newDocSize}</span>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Document Filename</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. database_schema_v3.pdf"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description Details</label>
                <textarea
                  placeholder="Explain what reference documents are for..."
                  value={newDocDesc}
                  onChange={(e) => setNewDocDesc(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddDocOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Upload Spec
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* EDIT DOCUMENT DIALOG */}
      {isEditDocOpen && activeProject && editingDoc && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-sm w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-teal-850" />
                <span>Edit Document Spec</span>
              </h3>
              <button 
                onClick={() => {
                  setIsEditDocOpen(false);
                  setEditingDoc(null);
                }}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateDocument} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Document Filename</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. database_schema_v3.pdf"
                  value={editDocName}
                  onChange={(e) => setEditDocName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Description Details</label>
                <textarea
                  placeholder="Explain what reference documents are for..."
                  value={editDocDesc}
                  onChange={(e) => setEditDocDesc(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditDocOpen(false);
                    setEditingDoc(null);
                  }}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Save Document
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ADD SHARED VARIABLE DIALOG */}
      {isAddVarOpen && activeProject && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-2xl w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Key className="w-4 h-4 text-teal-850" />
                <span>Create Shared Variable Document</span>
              </h3>
              <button 
                onClick={() => setIsAddVarOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddVariable} className="p-5 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Variable Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MONGO_REPLICA_SET"
                  value={newVarKey}
                  onChange={(e) => setNewVarKey(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-mono font-bold text-slate-700 focus:outline-none uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Document Description</label>
                <RichTextEditor
                  value={newVarVal}
                  onChange={(html) => setNewVarVal(html)}
                  placeholder="Write the document content and description here as an editable Word-like file..."
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddVarOpen(false)}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Create Document
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* EDIT SHARED VARIABLE DIALOG */}
      {isEditVarOpen && activeProject && editingVariable && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-150 shadow-xl max-w-2xl w-full overflow-hidden animate-fadeIn text-left">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-teal-850" />
                <span>Edit Shared Variable Document</span>
              </h3>
              <button 
                onClick={() => {
                  setIsEditVarOpen(false);
                  setEditingVariable(null);
                }}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1.5 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateVariable} className="p-5 space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Variable Name (Key)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MONGO_REPLICA_SET"
                    value={editVarKey}
                    onChange={(e) => setEditVarKey(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-mono font-bold text-slate-700 focus:outline-none uppercase"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Short Description</label>
                  <input
                    type="text"
                    placeholder="What is this variable used for?"
                    value={editVarDesc}
                    onChange={(e) => setEditVarDesc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-150 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Category Type</label>
                  <select
                    value={editVarType}
                    onChange={(e) => setEditVarType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-150 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="Environment">Environment</option>
                    <option value="Server Creds">Server Creds</option>
                    <option value="Database">Database</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Secure Mask</label>
                  <button
                    type="button"
                    onClick={() => setEditVarSecret(!editVarSecret)}
                    className={`w-full py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      editVarSecret 
                        ? 'bg-rose-50 border-rose-200 text-rose-800' 
                        : 'bg-slate-50 border-slate-150 text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{editVarSecret ? 'Mask Value' : 'Plain Text'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Document Value Canvas</label>
                <RichTextEditor
                  value={editVarVal}
                  onChange={(html) => setEditVarVal(html)}
                  placeholder="Enter credential strings or write rich notes here..."
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditVarOpen(false);
                    setEditingVariable(null);
                  }}
                  className="px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-800 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Save Document
                </button>
              </div>

            </form>

          </div>
        </div>
      )}


    </>
  );
}

