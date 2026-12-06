import { tracks } from "@/content/landing";
import { Section } from "./Section";

export function Tracks() {
  return (
    <Section
      id="tracks"
      title="Five tracks, one way of working"
      lead="Pick the track that matches your course or the job you want. Switch or combine them any time."
      className="border-t border-line"
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-left">
          <caption className="sr-only">Witness learning tracks</caption>
          <thead>
            <tr className="border-b border-line-strong text-[0.875rem] text-muted">
              <th scope="col" className="w-52 py-3 pr-6 font-medium">
                Track
              </th>
              <th scope="col" className="py-3 pr-6 font-medium">
                What you practise
              </th>
              <th scope="col" className="py-3 font-medium">
                Prepares you for
              </th>
            </tr>
          </thead>
          <tbody>
            {tracks.map((track) => (
              <tr key={track.name} className="border-b border-line align-top">
                <th scope="row" className="py-5 pr-6 font-semibold text-ink">
                  {track.name}
                </th>
                <td className="py-5 pr-6 text-muted">{track.practise}</td>
                <td className="py-5 text-muted">{track.preparesFor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
