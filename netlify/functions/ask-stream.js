import { redirectToProtectedAnswer } from "./_shared/legacy-redirect.mjs";

export const handler = async (event) => redirectToProtectedAnswer(event, true);
