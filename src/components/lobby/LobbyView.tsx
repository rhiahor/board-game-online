"use client";

import { useState } from "react";
import { presenceLabel } from "@/lib/utils/presence";
import HostControls from "@/components/rooms/HostControls";
import RulesModal from "@/app/create-room/components/RulesModal";
import { ITO_GAME_ID } from "@/constants/ito";
import Invite from "@/components/rooms/Invite";
import { FaArrowRight, FaCheck, FaClock, FaCrown, FaGamepad, FaPeopleGroup, FaPlus } from "react-icons/fa6";
import { LuCheck, LuCopy, LuPencil, LuX } from "react-icons/lu";
import type { Game, Player, Room } from "@/types";
import { Alert, Badge, Button, Heading, IconButton, Input, PageShell } from "@/components/ui";
import { getPlayerColor } from "@/lib/theme/playerColors";
import { splitRoomCode } from "@/lib/utils/roomCode";
import styles from "./LobbyView.module.css";

interface LobbyViewProps {
  room: Room;
  players: Player[];
  selectedGame?: Game;
  playerId: string | null;
  isHost: boolean;
  canStartGame: boolean;
  minPlayers: number;
  copied: boolean;
  busy: boolean;
  error: string | null;
  settings: {
    editing: boolean;
    value: number;
    onEdit: () => void;
    onChange: (value: number) => void;
    onCancel: () => void;
    onSave: () => void;
  };
  onCopy: () => void;
  onLeave: () => void;
  onStart: () => void;
  onReady: () => void;
  onKick: (id: string, name: string) => void;
}

export default function LobbyView({ room, players, selectedGame, playerId, isHost, canStartGame, minPlayers, copied, busy, error, settings, onCopy, onLeave, onStart, onReady, onKick }: LobbyViewProps) {
  const [rules, setRules] = useState(false);
  const offline = players.filter(p => !p.isOnline).map(p => p.name);
  const waiting = players.filter(p => !p.isHost && !p.isReady).map(p => p.name);
  const isReady = Boolean(players.find(player => player.id === playerId)?.isReady);
  const maxAllowedPlayers = selectedGame?.maxPlayer || 10;
  const settingsValid = Number.isFinite(settings.value) && settings.value >= room.currentPlayers && settings.value <= maxAllowedPlayers;
  const [codeHead, codeTail] = splitRoomCode(room.code);
  const readyCount = players.filter(player => player.isOnline && (player.isHost || player.isReady)).length;
  const openSeats = Math.max(0, room.maxPlayers - players.length);
  const waitingMessage = room.currentPlayers < minPlayers
    ? `ชวนเพื่อนเพิ่มอีก ${minPlayers - room.currentPlayers} คน ก็ครบขั้นต่ำแล้ว`
    : offline.length ? "รอ " + offline.join(" · ") + " กลับมา"
    : !canStartGame
      ? waiting.length ? "รอ " + waiting.join(" · ") + " กดพร้อม" : "กำลังตรวจสอบความพร้อม"
      : isHost ? "ทุกคนพร้อมแล้ว เริ่มความสนุกได้เลย!" : "ทุกคนพร้อมแล้ว รอหัวห้องเริ่มเกม";
  const playerHint = isReady ? "พร้อมแล้ว รอหัวห้องเริ่มเกม" : "กดพร้อม เพื่อบอกเพื่อนว่าคุณพร้อมเล่น";

  return (
    <PageShell width="lg" brandLink={false} className={styles.page} actions={
      <Button variant="outline" size="sm" onClick={onLeave} disabled={busy}>ออกจากห้อง</Button>
    }>
      <div className={styles.breadcrumb}><span>01 เข้าห้อง</span><span aria-hidden>—</span><strong>02 รวมแก๊ง</strong><span aria-hidden>—</span><span>03 เริ่มเกม</span></div>
      <section className={styles.hero} aria-labelledby="lobby-title">
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}><span /> THE GANG’S GETTING TOGETHER</span>
          <h1 id="lobby-title">โต๊ะนี้<span>รอเพื่อนอยู่</span></h1>
          <p>แชร์รหัส ชวนเพื่อนเข้ามา แล้วเตรียมสนุกไปด้วยกัน</p>
          <span className={styles.gameTag}><FaGamepad aria-hidden />{selectedGame?.name || room.gameType || "เกม"}{room.timeLimit != null && <span className={styles.tagTime}>· {room.timeLimit} นาที</span>}</span>
          {room.gameId === ITO_GAME_ID && <>
            <Button className="mt-2" variant="outline" onClick={() => setRules(true)}>ดูวิธีเล่นและตัวอย่าง</Button>
            <RulesModal isOpen={rules} gameName={selectedGame?.name || "Ito"} onClose={() => setRules(false)} />
          </>}
        </div>
        <div className={styles.invite}>
          <div className={styles.ticketLabel}><FaPeopleGroup aria-hidden /><span>รหัสชวนเพื่อน</span><span className={styles.ticketMark}>ROOM PASS</span></div>
          <span className={styles.code}>{codeHead}<span>-</span>{codeTail}</span>
          <Button variant="outline" size="sm" fullWidth onClick={onCopy} icon={copied ? <LuCheck aria-hidden /> : <LuCopy aria-hidden />}>
            {copied ? "คัดลอกแล้ว! ส่งให้เพื่อนได้เลย" : "คัดลอกรหัสห้อง"}
          </Button>
          <Invite code={room.code} />
          <span className={styles.copyStatus} role="status">{copied ? "คัดลอกรหัสห้องแล้ว" : "ส่งรหัสนี้ให้เพื่อนกรอกที่หน้าเข้าร่วมห้อง"}</span>
        </div>
      </section>

      {error && <Alert tone="danger" className="mb-6">{error}</Alert>}

      <div className={styles.content}>
        <section className={styles.playersPanel} aria-labelledby="players-title">
          <div className={styles.panelHeader}>
            <div><span className={styles.eyebrow}>AROUND THE TABLE</span><Heading level="h2" id="players-title">แก๊งของเรา</Heading></div>
            <div className={styles.capacity}>
              <Badge>{room.currentPlayers}/{room.maxPlayers} คน</Badge>
              {isHost && !settings.editing && <IconButton variant="ghost" size="sm" onClick={settings.onEdit} disabled={busy} label="แก้ไขจำนวนผู้เล่น" icon={<LuPencil aria-hidden />} />}
            </div>
          </div>
          {isHost && settings.editing && <div className={styles.settings}>
            <Input type="number" label="จำนวนผู้เล่นสูงสุด" min={room.currentPlayers} max={maxAllowedPlayers} value={Number.isFinite(settings.value) ? settings.value : ""} onChange={e => settings.onChange(parseInt(e.target.value))} disabled={busy} className="w-24" />
            <IconButton variant="primary" size="sm" onClick={settings.onSave} disabled={busy || !settingsValid} label="บันทึก" icon={<LuCheck aria-hidden />} />
            <IconButton variant="outline" size="sm" onClick={settings.onCancel} disabled={busy} label="ยกเลิก" icon={<LuX aria-hidden />} />
          </div>}
          <p className={styles.panelHint}>เช็กชื่อและสถานะความพร้อมก่อนเริ่มเกม</p>
          <ul className={styles.playerList} aria-label="รายชื่อผู้เล่น">
              {players.map((player, index) => <li
                key={player.id}
                className={styles.player}
                data-self={player.id === playerId || undefined}
              >
                <span className={styles.avatar} data-offline={!player.isOnline} style={{ backgroundColor: getPlayerColor(index) }} aria-hidden>{player.name.trim().charAt(0).toUpperCase() || "?"}</span>
                <div className={styles.playerInfo}>
                  <div className={styles.name}><span title={player.name}>{player.name}</span>{player.id === playerId && <span className={styles.you}>คุณ</span>}</div>
                  <span className={styles.presence}><span data-state={player.presence} />{presenceLabel(player)}</span>
                </div>
                <div className={styles.playerStatus}>
                  {player.isHost ? <Badge tone="primary"><FaCrown aria-hidden />หัวห้อง</Badge> : !player.isOnline ? null : player.isReady ? <Badge tone="success"><FaCheck aria-hidden />พร้อม</Badge> : <span className={styles.waiting}><FaClock aria-hidden />ยังไม่พร้อม</span>}
                  {isHost && !player.isHost && <IconButton variant="ghost" size="sm" onClick={() => onKick(player.id, player.name)} disabled={busy} label={`นำ ${player.name} ออกจากห้อง`} icon={<LuX aria-hidden />} />}
                </div>
              </li>)}
          </ul>
          {playerId && room.status === "waiting" && <HostControls room={room} playerId={playerId} players={players} />}
          {openSeats > 0 && <div className={styles.emptySeat}><span><FaPlus aria-hidden /></span><div><strong>ยังมีที่ว่างอีก {openSeats} ที่</strong><p>ส่งรหัสห้อง ชวนเพื่อนมานั่งด้วยกัน</p></div></div>}
        </section>

        <aside className={styles.readyPanel} aria-labelledby="ready-title">
          <span className={styles.readyIcon}><FaGamepad aria-hidden /></span>
          <span className={styles.eyebrow}>READY WHEN YOU ARE</span>
          <Heading level="h2" id="ready-title">{canStartGame ? "พร้อมลุยแล้ว!" : "เช็กความพร้อม"}</Heading>
          <div className={styles.readyCount}><strong>{readyCount}</strong><span>/ {players.length} คนพร้อม</span></div>
          <progress className={styles.progress} value={readyCount} max={Math.max(1, players.length)} aria-label="จำนวนผู้เล่นที่พร้อม" />
          <p className={styles.waitingMessage} role="status">{waitingMessage}</p>
          <dl className={styles.details}>
            <div><dt>ผู้เล่นขั้นต่ำ</dt><dd>{minPlayers} คน</dd></div>
            {room.timeLimit != null && <div><dt>เวลาเล่น</dt><dd>{room.timeLimit} นาที</dd></div>}
            <div><dt>หน้าที่ของคุณ</dt><dd>{isHost ? "หัวห้อง" : "ผู้เล่น"}</dd></div>
          </dl>
          <div className={styles.actionDock}>
            <p className={styles.dockStatus} role="status">
              <strong>{readyCount}/{players.length} คนพร้อม</strong>
              <span>{isHost || isReady ? waitingMessage : playerHint}</span>
            </p>
            {isHost ? (
              <Button size="lg" fullWidth onClick={onStart} disabled={!canStartGame || busy} loading={busy}>
                เริ่มเกม<FaArrowRight aria-hidden />
              </Button>
            ) : (
              <Button variant={isReady ? "outline" : "primary"} size="lg" fullWidth onClick={onReady} disabled={busy} loading={busy} icon={<FaCheck aria-hidden />}>
                {isReady ? "ยกเลิกความพร้อม" : "พร้อมเล่นแล้ว!"}
              </Button>
            )}
            <p className={styles.actionHint}>{isHost ? "เมื่อเพื่อนพร้อมครบ หัวห้องกดเริ่มเกมได้เลย" : playerHint}</p>
          </div>
        </aside>
      </div>
      <p className={styles.footer}>คนละจอ แต่ความสนุกโต๊ะเดียวกัน</p>
    </PageShell>
  );
}
