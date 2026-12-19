CREATE VIEW v_player_season_batting AS
SELECT p.id player_id,p.name player_name,m.season_year season,SUM(b.runs) total_runs,
 SUM(b.balls) balls,SUM(b.fours) fours,SUM(b.sixes) sixes,SUM(b.outs) outs,
 ROUND(100.0*SUM(b.runs)/NULLIF(SUM(b.balls),0),2) strike_rate
FROM batting_stats b JOIN matches m ON m.id=b.match_id JOIN players p ON p.id=b.player_id
GROUP BY p.id,p.name,m.season_year;
CREATE VIEW v_player_season_bowling AS
SELECT p.id player_id,p.name player_name,m.season_year season,SUM(b.wickets) wickets,
 SUM(b.balls) balls,SUM(b.runs_conceded) runs_conceded
FROM bowling_stats b JOIN matches m ON m.id=b.match_id JOIN players p ON p.id=b.player_id
GROUP BY p.id,p.name,m.season_year;
CREATE VIEW view_top_scorers AS
SELECT player_id,player_name,SUM(total_runs) total_runs,SUM(balls) balls,SUM(fours) fours,SUM(sixes) sixes,
 ROUND(1.0*SUM(total_runs)/NULLIF(SUM(outs),0),2) batting_average,
 ROUND(100.0*SUM(total_runs)/NULLIF(SUM(balls),0),2) strike_rate
FROM v_player_season_batting GROUP BY player_id,player_name;
CREATE VIEW view_top_wicket_takers AS
SELECT player_id,player_name,SUM(wickets) wickets,SUM(balls) balls,SUM(runs_conceded) runs_conceded,
 ROUND(6.0*SUM(runs_conceded)/NULLIF(SUM(balls),0),2) economy
FROM v_player_season_bowling GROUP BY player_id,player_name;
