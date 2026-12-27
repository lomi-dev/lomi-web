# Homepage newsletter

`NewsletterSection.astro` places the headline and description beside the signup
form, stacked below 900px. It takes an `id` and is reused by Devlog, Remote and
Mobile App. Copy and form feedback come from the existing CMS fields.
The homepage passes `large`, which sets the headline as large as the hero's, and adds the
hero's download button, so the page ends with an action.
`NewsletterSignup.astro` and its per-instance controller retain native email
validation, a pending guard, strict accepted-response handling, errors, retry and
cancellation on disconnect. An accepted signup shows a check in the submit
button. Editing the address clears the accepted state.

The form has an explicit label and live feedback. Without JavaScript the section
stays readable and the form explains how to enable it. An unconfigured endpoint
retains the existing unavailable state.
