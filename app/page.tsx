import { currentUser } from "@clerk/nextjs/server";

import { redirect } from "next/navigation";

import Landingpage from './components/LandingPage'

export default async function Homepage() {
  const user = await currentUser();

  if (!user)return <Landingpage />;
  return redirect("/events");

}
