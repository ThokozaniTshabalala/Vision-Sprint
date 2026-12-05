// Default reply to a website enquiry. Swap in the real template here; q is the enquiry, me is the signed-in team member.
export const replyTemplate = (q, me) => ({
  subject: `Re: your ${q.projectType || 'project'} enquiry — Vision Sprint`,
  body: `Hi ${q.name.split(' ')[0]},

Thank you for reaching out to Vision Sprint about your ${q.projectType || 'project'}.

[Your reply here]

Kind regards,
${me.fullName || 'The Vision Sprint team'}
Vision Sprint`,
});
