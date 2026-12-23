import { useState } from "react";
import Icon from "./Icon";

// Shows a still first and only loads the YouTube player when you press play.
export default function Video({ id, title, poster }) {
  const [playing, setPlaying] = useState(false);
  const [noStill, setNoStill] = useState(false);

  if (playing) {
    return (
      <div className="video">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&loop=1&playlist=${id}`}
          title={title}
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <button type="button" className="video" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}>
      <img src={noStill ? poster : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" onError={() => setNoStill(true)} />
      <span className="video-play"><Icon name="play" size={30} /></span>
    </button>
  );
}
