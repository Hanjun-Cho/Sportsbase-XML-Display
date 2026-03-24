from lxml import etree

def get_code_data(code: str):
    code_split = code.split(" - ")
    
    if len(code_split) == 1:
        return

    space_split = code_split[0].split(" ")
    player_id = space_split[-1].removeprefix("(").removesuffix(")")
    return {
        "player_id": player_id,
        "code": code_split[1]
    }

def get_player_data(row_code: str):
    row_split = row_code.split(" ")
    
    number = row_split[0].removesuffix(".")
    player_id = row_split[len(row_split)-1].removeprefix("(").removesuffix(")")
    name = str.join(" ", row_split[1:len(row_split)-1])

    return {
            "name": name,
            "number": number,
            "player_id": player_id
    }

def get_players(rows: list):
    players = {}

    for row in rows:
        row_code = row.xpath(".//code/text()")[0]
        rgb_code = row.xpath(".//R/text()")[0]
        code_data = get_player_data(row_code)
                                                                                
        players[code_data["player_id"]] = {
            "player_id": code_data['player_id'],
            "name": code_data["name"],
            "number": code_data["number"],
            "rgb": rgb_code
        }
                                                                        
    return players

def get_team_name(code: str):
    code_split = code.split(" ")
    team_name = str.join(" ", code_split[0:len(code_split)-1])
    team_id = code_split[-1].removeprefix("(").removesuffix(")")
    return {
        "team_id": team_id,
        "name": team_name
    }

def get_events(path: str):
    tree = etree.parse(path) 
    root = tree.getroot()
    
    all_instances = root.xpath("//instance")
    rows = root.xpath("//row")

    home_players = []
    away_players = []
    rgb_to_team = {}

    players = get_players(rows) 


    previous_player = ""
    passes = []

    # ---------- GET EVENT DATA -------------
    for i in range(0, len(all_instances)):
        instance = all_instances[i]
        id = int(instance.xpath(".//ID/text()")[0])
        code = instance.xpath(".//code/text()")[0]
        labels = instance.xpath(".//label")
        
        code_data = get_code_data(code)

        if code_data == None:
            continue

        team = get_team_name(labels[0].xpath(".//text/text()")[0])
        pos_y = labels[-1].xpath(".//text/text()")[0]
        pos_x = labels[-2].xpath(".//text/text()")[0]

        if pos_x != 'None':
            pos_x = float(pos_x)

        if pos_y != 'None':
            pos_y = float(pos_y)

        if previous_player != code_data["player_id"]:
            previous_player = code_data["player_id"]

            player_id = code_data['player_id']
            if 'team' not in players[player_id]:
                players[player_id]['team'] = team

                if players[player_id]['rgb'] not in rgb_to_team:
                    rgb_to_team[players[player_id]['rgb']] = team

            pass_event = {}
            pass_event['id'] = id
            pass_event['player_id'] = code_data['player_id']
            pass_event['player_name'] = players[code_data['player_id']]['name']
            pass_event['player_number'] = players[code_data['player_id']]['number']
            pass_event['team'] = team
            pass_event['codes'] = [
                code_data['code']
            ]

            pass_event['locations'] = {
                "start_x": pos_x,
                "start_y": pos_y,
                "end_x": -1,
                "end_y": -1
            }

            passes.append(pass_event)

            if len(passes) == 1:
               continue 
            
            passes[-2]['locations']['end_x'] = pos_x
            passes[-2]['locations']['end_y'] = pos_y
        else:
            passes[-1]['codes'].append(code_data['code'])


    # ---------- DETERMINE HOME / AWAY TEAM -------------
    home_team_rgb = ""
    away_team_rgb = ""
    for player_id in players:
        player = players[player_id]
        if home_team_rgb == "":
            home_team_rgb = player['rgb']

        if player['rgb'] == home_team_rgb:
            player['team'] = rgb_to_team[home_team_rgb]
            player['team']['isHome'] = True 
            home_players.append(player)
            continue

        if away_team_rgb == "":
            away_team_rgb = player['rgb']
        player['team'] = rgb_to_team[away_team_rgb]
        player['team']['isHome'] = False 
        away_players.append(player)

    rgb_to_team[home_team_rgb]['isHome'] = True
    rgb_to_team[away_team_rgb]['isHome'] = False 

    return {
            "players": players,
            "home_players": home_players,
            "away_players": away_players,
        "home_team": rgb_to_team[home_team_rgb],
        "away_team": rgb_to_team[away_team_rgb],
        "passes": passes
    } 
        

get_events("./test.xml")
