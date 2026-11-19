import ProjectCoreDialogs from './ProjectCoreDialogs';
import ProjectDocumentVariableDialogs from './ProjectDocumentVariableDialogs';
import ProjectTaskDialogs from './ProjectTaskDialogs';

type DialogContext = Record<string, any>;

export default function ProjectDialogs({ context }: { context: DialogContext }) {
  return (
    <>
      <ProjectCoreDialogs context={context} />
      <ProjectDocumentVariableDialogs context={context} />
      <ProjectTaskDialogs context={context} />
    </>
  );
}
