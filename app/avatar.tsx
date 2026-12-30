const palette = [
  ["#ffd189", "#c9784b", "#222139", "#4b53be"],
  ["#fbc8d8", "#eea872", "#302236", "#a04465"],
  ["#abdfd4", "#be7443", "#231d2e", "#f5ab35"],
  ["#d1c7ff", "#ad5f39", "#231e2b", "#e9825a"],
  ["#b9dafd", "#db8955", "#281c29", "#256266"],
  ["#ffd5b6", "#ec9967", "#41273c", "#674cc4"],
  ["#b6e5ce", "#e4a16d", "#241929", "#497aed"],
  ["#ffc2ab", "#ba6d47", "#27152c", "#fdd37c"],
  ["#d6cdfd", "#ae6740", "#3e2637", "#163454"],
  ["#bce1f8", "#dc8750", "#292238", "#643cf2"],
  ["#fae695", "#d98153", "#30253c", "#e1564a"],
  ["#f3cadd", "#f4ad81", "#302038", "#017c72"],
];
export default function Avatar({
  face,
  size = 64,
}: {
  face: number;
  size?: number;
}) {
  const [bg, skin, hair, tee] = palette[face] || palette[0],
    i = face % 6;
  const long = i % 2 === 1;
  const glasses = [2, 3, 6, 11].includes(face);
  return (
    <svg
      className="face"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden
    >
      <g>
        <path fill={bg} d="M0 0h100v100H0z" />
        <g transform={"rotate(" + [-7, 6, 1, -5, 7, -4][i] + " 50 50)"}>
          {long && (
            <path
              d="M18 51Q14 11 51 11T83 53Q87 64 92 84L76 93H16Q6 75 18 51Z"
              fill={hair}
            />
          )}
          {i === 3 && (
            <g fill={hair}>
              <circle cx="24" cy="25" r="16" />
              <circle cx="78" cy="22" r="17" />
            </g>
          )}
          <path d="M5 110Q12 76 49 76Q88 76 95 110" fill={tee} />
          <path d="M38 64V79Q49 93 62 79V63" fill={skin} />
          <path d="M38 70q13 14 24 2V61H38Z" fill="#431329" opacity=".36" />
          <path
            d="M24 41Q11 38 18 55Q20 60 29 58M74 42Q89 36 83 53Q80 60 72 58"
            fill={skin}
          />
          <path
            d="M24 44Q20 16 50 15Q80 14 77 45Q78 76 50 77Q24 75 24 44"
            fill={skin}
          />
          <path
            d={
              [
                "M23 48Q11 32 22 24Q9 5 34 12Q42-2 61 10Q85 6 79 25Q88 32 76 47L70 30Q54 42 36 30L40 36L29 32Z",
                "M22 53Q10 10 51 11Q85 6 79 51Q68 41 63 24Q45 42 28 39L22 68Z",
                "M24 44Q12 27 22 16Q33 6 49 9Q71 5 78 23Q82 33 76 44L68 28Q51 34 33 28Z",
                "M23 48Q13 14 49 10Q86 9 78 49L70 26Q66 32 54 32L53 25L48 33H30Z",
                "M23 48Q10 37 20 24Q12 20 16 13Q27 18 35 10Q53-4 61 9Q83 6 81 29L76 46L68 29Q48 20 32 33Z",
                "M19 51Q12 9 45 9Q81 3 80 51L68 32L66 39Q52 36 45 22Q39 34 28 38L22 61Z",
              ][i]
            }
            fill={hair}
          />
          {i === 2 && (
            <path
              d="M17 28Q14 1 49 4Q73 4 79 26L94 30Q79 36 62 30Q44 23 17 31Z"
              fill="#286a68"
            />
          )}
          {i === 0 && (
            <path
              d="M25 22Q32 24 41 16M47 15Q53 20 61 17"
              stroke="#514160"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
          <g fill="#301d2b">
            <ellipse cx="39" cy="48" rx="2.4" ry="3.5" />
            <ellipse cx="62" cy="48" rx="2.4" ry="3.5" />
          </g>
          <g fill="none" strokeLinecap="round">
            <path
              d="M33 41q5-4 10-2M57 39q6-2 10 2"
              stroke={hair}
              strokeWidth="2.5"
            />
            <path d="M49 48l-2 7 5 1" stroke="#873a2d" strokeWidth="1.6" />
            {glasses && (
              <g stroke="#29203c" strokeWidth="2.5">
                <circle cx="38" cy="48" r="10" />
                <circle cx="63" cy="48" r="10" />
                <path d="M48 46h5M28 46l-6-3M73 46l5-2" />
              </g>
            )}
            <path
              d={
                i % 3 === 0
                  ? "M42 61Q50 74 59 60Q51 63 42 61Z"
                  : "M43 61Q50 69 58 61"
              }
              fill={i % 3 === 0 ? "#fff4da" : "none"}
              stroke="#582035"
              strokeWidth="2.1"
            />
            <path
              d="M31 56h5M65 56h5"
              stroke="#cd4747"
              opacity=".55"
              strokeWidth="4"
            />
            {long && (
              <path
                d="M20 57q-5 12 5 7M81 56q4 12-5 8"
                stroke="#ffcf5d"
                strokeWidth="3"
              />
            )}
            <path
              d="M34 80Q50 98 66 80"
              stroke="#fff"
              opacity=".8"
              strokeWidth="3"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}
