import type { ChecklistAnswers, ChecklistId, ProposalPlan } from '../../api/types'

export interface ChecklistQuestion {
  id: ChecklistId
  text: string
  options: readonly string[]
}

const yesNo = ['Yes', 'No']
const yesNoNa = [...yesNo, 'N/A']

/** The live portal's questions, by group. The first of "Document Verification" is only for financed plans. */
export function checklistGroups(plan: Pick<ProposalPlan, 'termMonths'> | undefined) {
  const financing: ChecklistQuestion = {
    id: 'financing',
    text: 'Is the customer pre-qualified or approved by the financing company?',
    options: yesNo,
  }
  const groups: { title: string; questions: ChecklistQuestion[] }[] = [
    {
      title: 'Property Verification',
      questions: [
        {
          id: 'recentPurchase',
          text: 'Has the homeowner purchased the home within the last 3 months?',
          options: yesNo,
        },
      ],
    },
    {
      title: 'Utility Bill',
      questions: [
        {
          id: 'utilityBill',
          text: 'Do you have a utility bill where the address matches the site, the whole account number is visible, and the name matches at least one name on the utility packet (if applicable)?',
          options: [...yesNoNa, 'Will Submit Later'],
        },
      ],
    },
    {
      title: 'Document Verification',
      questions: [
        ...(plan?.termMonths ? [financing] : []),
        {
          id: 'packetName',
          text: 'Is the name of the Utility Account Holder on the Utility Packet?',
          options: yesNoNa,
        },
        { id: 'packetSigned', text: 'Is the Utility Packet signed?', options: yesNoNa },
        {
          id: 'agreementName',
          text: 'Did you use the legal name of the financially responsible property owner on the Agreement?',
          options: yesNo,
        },
        { id: 'agreementSigned', text: 'Is the Agreement signed?', options: yesNo },
      ],
    },
  ]
  return groups
}

/** The live portal calls the checklist complete once every question has an answer, whatever it is. */
export const isComplete = (answers: ChecklistAnswers, plan: ProposalPlan | undefined) =>
  checklistGroups(plan).every((g) => g.questions.every((q) => answers[q.id]))
