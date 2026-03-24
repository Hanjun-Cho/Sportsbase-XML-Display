import { useState } from "react";

function SquadListPlayer(props) {
  const [mouseEntered, setMouseEntered] = useState(false);
  const elementColor = props.isHome ? 'blue' : 'red';

  function selectPlayer() {
    if(props.isSelected(props.data["player_id"])) {
      props.deselectPlayer(props.data["player_id"]);
    }
    else {
      props.selectPlayer(props.data["player_id"]);
    }
    setMouseEntered(false);
  }

  return (
    <div className="squadlist-player"
      onMouseEnter={() => setMouseEntered(true)} 
      onMouseLeave={() => setMouseEntered(false)} 
      onMouseDown={() => selectPlayer()}
      style={{
        backgroundColor: (props.isSelected(props.data['player_id'])) ? (mouseEntered ? 'yellow' : elementColor) : (mouseEntered ? 'yellow' : 'black')
      }}
    >
      <p>{props.data["name"]}</p>
    </div>
  )
}

export default SquadListPlayer;
