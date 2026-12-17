import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-guard";
import { canEditOwnedEntity } from "@/lib/permissions";
import { FORM_TEMPLATE_MAP, isValidFormType } from "@/constants/forms";
import { getFormSubmissionById } from "@/services/form.service";
import { FORM_VALIDATION_MAP } from "@/validations";
import { FormRenderer } from "@/components/forms/FormRenderer";

export const dynamic = "force-dynamic";

export default async function ViewFormSubmissionPage({
  params,
}: {
  params: Promise<{ patientId: string; formType: string; submissionId: string }>;
}) {
  const { patientId: rawPatientId, formType, submissionId } = await params;
  const patientId = decodeURIComponent(rawPatientId);

  if (!isValidFormType(formType)) {
    notFound();
  }

  const [user, result] = await Promise.all([
    getCurrentUser(),
    getFormSubmissionById(submissionId).catch(() => null),
  ]);
  if (!result || result.submission.formType !== formType) {
    notFound();
  }

  const template = FORM_TEMPLATE_MAP[formType];
  const defaults = FORM_VALIDATION_MAP[formType].getDefaults(patientId);
  const mergedData = { ...defaults, ...(result.submission.formData || {}) };

  const backHref = template.repeatable
    ? `/records/${encodeURIComponent(patientId)}/forms/${formType}`
    : `/records/${encodeURIComponent(patientId)}`;

  const canEdit = Boolean(
    user && canEditOwnedEntity(user, result.submission.createdBy)
  );
  const editHref = canEdit
    ? `/records/${encodeURIComponent(patientId)}/forms/${formType}/${submissionId}/edit`
    : undefined;

  return (
    <FormRenderer
      mode="view"
      formType={formType}
      patientId={result.patient?.patientId || patientId}
      patientName={result.patient?.fullName}
      submissionId={result.submission._id}
      submissionStatus={result.submission.status}
      revision={result.submission.revision}
      initialData={mergedData}
      revisions={result.revisions}
      backHref={backHref}
      editHref={editHref}
    />
  );
}
