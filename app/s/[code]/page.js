import Game from "../../Game";

export default async function StallPage({ params }) {
  const { code } = await params;
  return <Game code={code} />;
}
