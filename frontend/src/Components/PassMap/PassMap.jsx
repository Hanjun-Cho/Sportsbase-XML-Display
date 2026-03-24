import './../Pitch.css';
import { useEffect } from "react";
import { createArrowChart } from './../ArrowMap.jsx';

function PassMap(props) {
  useEffect(() => {
    if (!props.passData || !props.teamData || !props.playerData || !props.pitchRect) return;
    const data = props.passData.filter(d => d.codes.some(tag => tag.toLowerCase().includes("passing") || tag.toLowerCase().includes("passes")));
    const { container, tooltip, cleanup } = createArrowChart(data, props.playerData, props.pitchRect, props.teamData, props.selectedPlayers);
    const map = document.getElementById('map');
    map.innerHTML = "";
    map.append(container);

    return () => { tooltip.remove(); cleanup(); };
  }, [props.passData, props.pitchRect, props.selectedPlayers]);

  const passMapStyle = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%"
  }

  return (
    <div id='map' style={passMapStyle} />
  );
}

export default PassMap;
