const timeOffColors: { [key: number]: string } = {
  1: '#85dadf',
  2: '#95c7f9',
  3: '#d8052580',
  4: '#00697d',
  5: '#ffd700',
  6: '#aaaaaa',
}

export default function TimeOffLegend() {
  return (
    <div className="flex flex-wrap items-center gap-6 px-6 text-sm text-slate-700 w-full justify-center">
      <div className="flex items-center">
        <span className={`inline-block h-3 w-3 rounded-full mr-2 align-middle`} style={{ backgroundColor: timeOffColors[1] }} /> Feiertag
      </div>
      <div className="flex items-center">
        <span className={`inline-block h-3 w-3 rounded-full mr-2 align-middle`} style={{ backgroundColor: timeOffColors[2] }} /> Urlaub
      </div>
      <div className="flex items-center">
        <span className={`inline-block h-3 w-3 rounded-full mr-2 align-middle`} style={{ backgroundColor: timeOffColors[3] }} /> Krank
      </div>
      <div className="flex items-center">
        <span className={`inline-block h-3 w-3 rounded-full mr-2 align-middle`} style={{ backgroundColor: timeOffColors[4] }} /> Stunden abbauen
      </div>
      <div className="flex items-center">
        <span className={`inline-block h-3 w-3 rounded-full mr-2 align-middle`} style={{ backgroundColor: timeOffColors[5] }} /> Schule / Weiterbildung
      </div>
      <div className="flex items-center">
        <span className={`inline-block h-3 w-3 rounded-full mr-2 align-middle`} style={{ backgroundColor: timeOffColors[6] }} /> Abwesend ohne Lohnfortzahlung
      </div>
    </div>
  )
}