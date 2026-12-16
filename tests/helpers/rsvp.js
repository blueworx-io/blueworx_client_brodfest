// Filling in the RSVP form. Every field that shows is needed (Mark, 12 Nov
// 2026) except allergies, and dietary and the partner question only show to
// someone coming (Mark, 15 Dec 2026), so specs that send a reply fill it the
// way a guest has to. Allergies shows only for the dietary choice "Other"
// (Luke, 16 Dec 2026).

// The invitee's own fields. `scope` is the page, or the panel holding the form.
// Someone not coming is only asked who they are.
export async function fillInvitee(scope, { name, email, phone = '7700 900123', attending = 'yes', dietary = 'none', allergies = '' }) {
  await scope.locator('#bf-name').fill(name);
  await scope.locator('#bf-phone').fill(phone);
  await scope.locator('#bf-email').fill(email);
  await attendingRadio(scope, attending).check();
  if ('yes' !== attending) return;
  await scope.locator('#bf-dietary').selectOption(dietary);
  if (allergies) await scope.locator('#bf-allergies').fill(allergies);
}

export const attendingRadio = (scope, answer) => scope.locator(`input[name="attending"][value="${answer}"]`);
export const partnerRadio = (scope, answer) => scope.locator(`input[name="with_guest"][value="${answer}"]`);

// Coming, on their own.
export async function comingAlone(scope) {
  await attendingRadio(scope, 'yes').check();
  await partnerRadio(scope, 'no').check();
}
