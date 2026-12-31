import { useEffect, useState } from "react";

/* Photorealistic avatar: one picture per sex, style, age group and build (see photoName in avatar-params.js).
   The next picture is loaded first and then fades in over the old one, so the figure never flashes. */
export default function AvatarPhoto({ name, portrait, label, onFail }) {
  var [shown, setShown] = useState([]);  // the last two pictures, the newest on top

  useEffect(function () {
    var alive = true;
    var img = new Image();
    img.onload = function () {
      if (alive) setShown(function (old) { return old.filter(function (n) { return n !== name; }).slice(-1).concat(name); });
    };
    img.onerror = function () { if (alive) onFail(); };
    img.src = "/avatars/" + name + ".webp";
    return function () { alive = false; };
  }, [name, onFail]);

  return (
    <div className={"avatar-photo" + (portrait ? " is-portrait" : "")} role="img" aria-label={label}>
      {shown.map(function (n) { return <img key={n} src={"/avatars/" + n + ".webp"} alt="" draggable="false" />; })}
    </div>
  );
}
