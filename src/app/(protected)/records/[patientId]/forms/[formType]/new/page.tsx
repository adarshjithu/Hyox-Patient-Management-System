import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-guard";
import { FORM_TEMPLATE_MAP, isValidFormType } from "@/constants/forms";
import { getRecordWorkspace } from "@/services/record.service";
import { listFormSubmissions } from "@/services/form.service";
import { buildInitialFormData } from "@/lib/form-page-helpers";
import { FormRenderer } from "@/components/forms/FormRenderer";

export const dynamic = "force-dynamic";

export default async function NewFormSubmissionPage({
  params,
}: {
  params: Promise<{ patientId: string; formType: string }>;
}) {
  const { patientId: rawPatientId, formType } = await params;
  const patientId = decodeURIComponent(rawPatientId);

  if (!isValidFormType(formType)) {
    notFound();
  }

  const user = await getCurrentUser();
  const template = FORM_TEMPLATE_MAP[formType];
  const workspace = await getRecordWorkspace(patientId, user ?? undefined);
  if (!workspace) {
    notFound();
  }

  const existing = await listFormSubmissions({
    patientId,
    formType,
    user: user ?? undefined,
  });
  if (!template.repeatable && existing[0]) {
    if (existing[0].canEdit) {
      redirect(
        `/records/${encodeURIComponent(patientId)}/forms/${formType}/${existing[0]._id}/edit`
      );
    }
    redirect(
      `/records/${encodeURIComponent(patientId)}/forms/${formType}/${existing[0]._id}`
    );
  }

  const initialData = buildInitialFormData(formType, workspace.patient);
  const backHref =
    template.repeatable && existing.length > 0
      ? `/records/${encodeURIComponent(patientId)}/forms/${formType}`
      : `/records/${encodeURIComponent(patientId)}`;

  return (
    <FormRenderer
      mode="create"
      formType={formType}
      patientId={workspace.patient.patientId}
      patientName={workspace.patient.fullName}
      initialData={initialData}
      backHref={backHref}
    />
  );
}
