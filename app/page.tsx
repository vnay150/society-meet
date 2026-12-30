import { getChatGPTUser, chatGPTSignInPath } from "./chatgpt-auth";
import SocietyMeet from "./society-meet";
export const dynamic = "force-dynamic";
export default async function Page() {
  const user = await getChatGPTUser();
  return <SocietyMeet signedIn={!!user} signIn={chatGPTSignInPath("/")} />;
}
