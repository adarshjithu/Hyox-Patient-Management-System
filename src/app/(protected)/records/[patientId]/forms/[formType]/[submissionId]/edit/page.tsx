import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth-guard";
import { canEditOwnedEntity } from "@/lib/permissions";
import { FORM_TEMPLATE_MAP, isValidFormType } from "@/constants/forms";
import { getFormSubmissionById } from "@/services/form.service";
import { FORM_VALIDATION_MAP } from "@/validations";
import { FormRenderer } from "@/components/forms/FormRenderer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageBreadcrumbBar } from "@/components/shared/PageBreadcrumbBar";

export const dynamic = "force-dynamic";

export default async function EditFormSubmissionPage({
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
  const backHref = template.repeatable
    ? `/records/${encodeURIComponent(patientId)}/forms/${formType}`
    : `/records/${encodeURIComponent(patientId)}`;

  const canEdit = Boolean(
    user && canEditOwnedEntity(user, result.submission.createdBy)
  );
  if (!canEdit) {
    return (
      <div className="max-w-2xl space-y-4">
        <PageBreadcrumbBar
          backHref={backHref}
          items={[
            { label: "Records", href: "/records" },
            {
              label: patientId,
              href: `/records/${encodeURIComponent(patientId)}`,
            },
            { label: template.formTitle },
          ]}
        />
        <Card className="border-amber-200 bg-white">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 text-amber-700">
              <ShieldAlert className="size-5" />
              <CardTitle className="text-base">Edit Permission Restricted</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>
              Sub-admin accounts can only edit or amend forms that they created. You can
              still view this form submission in read-only mode.
            </p>
            <Link
              href={`/records/${encodeURIComponent(patientId)}/forms/${formType}/${submissionId}`}
            >
              <Button size="sm" variant="outline">
                <Eye className="size-4" />
                <span>View Form</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const defaults = FORM_VALIDATION_MAP[formType].getDefaults(patientId);
  const mergedData = { ...defaults, ...(result.submission.formData || {}) };

  return (
    <FormRenderer
      mode="edit"
      formType={formType}
      patientId={result.patient?.patientId || patientId}
      patientName={result.patient?.fullName}
      submissionId={result.submission._id}
      submissionStatus={result.submission.status}
      revision={result.submission.revision}
      initialData={mergedData}
      revisions={result.revisions}
      backHref={backHref}
    />
  );
}
