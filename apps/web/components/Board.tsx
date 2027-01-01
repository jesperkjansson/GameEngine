"use client";
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  Background, BackgroundVariant, EdgeLabelRenderer, Handle, Panel, Position, ReactFlow, ReactFlowProvider, useNodesState, useReactFlow,
  type Connection, type Edge, type EdgeProps, type Node, type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import { Maximize, Plus, X, ZoomIn, ZoomOut } from "lucide-react";
import { KINDS, addLink, addScene, editLink, editScene, mentionsIn, own, removeLink, removeScene, secretsIn, type Campaign, type Id } from "@gme/core";
import { styleById } from "@gme/styles";
import { Button, Card, IconButton, TextField } from "@gme/ui";
import { useAddress } from "@/lib/address";
import { markFresh } from "@/lib/fresh";
import { list, t, tn } from "@/lib/i18n";
import { line } from "@/lib/line";
import { sceneName } from "@/lib/names";
import { useCampaign } from "@/lib/store";
import s from "./Board.module.css";

const WIDTH = 240;
const STEP = 20;

/** "2 people, 1 clue, 1 secret" */
function contents(c: Campaign, id: Id): string {
  const body = c.scenes[id]!.body, secrets = secretsIn(body);
  const kinds = mentionsIn(body).map((who) => own(c.entities, who)?.kind);
  const counts = KINDS.map((kind) => [kind, kinds.filter((k) => k === kind).length] as const).filter(([, n]) => n);
  return list([...counts.map(([kind, n]) => tn(`count.${kind}`, n)), ...(secrets ? [tn("count.secret", secrets)] : [])]);
}

const SceneNode = memo(function SceneNode({ id, selected }: NodeProps) {
  const scene = useCampaign((c) => c.campaign?.scenes[id]);
  const footer = useCampaign((c) => (c.campaign?.scenes[id] ? contents(c.campaign, id) : ""));
  const { scene: open } = useAddress();
  if (!scene) return null;
  return (
    <div className={s.card}>
      <Handle type="target" position={Position.Left} className={s.target} />
      <Card titleId={`card-${id}`} title={scene.title || t("scene.untitled")} text={scene.summary} footer={footer} selected={selected || open === id} />
      <Handle type="source" position={Position.Right} className={`${s.source} source`} />
    </div>
  );
});

/** Which line's words are being written. */
const Writing = createContext<{ id: Id | null; set: (id: Id | null) => void }>({ id: null, set: () => {} });

const Way = memo(function Way({ id, source, target, sourceX, sourceY, targetX, targetY }: EdgeProps) {
  const style = styleById(useCampaign((c) => c.campaign!.styleId));
  const when = useCampaign((c) => c.campaign!.links.find((l) => l.id === id)?.when ?? "");
  const from = useCampaign((c) => sceneName(c.campaign!, source)), to = useCampaign((c) => sceneName(c.campaign!, target));
  const change = useCampaign((c) => c.change);
  const writing = useContext(Writing);
  const { d, mid } = useMemo(() => line({ x: sourceX, y: sourceY }, { x: targetX - 2, y: targetY }, style), [sourceX, sourceY, targetX, targetY, style]);
  const names = { from, to };
  // Narrow enough to leave some line to see on both sides.
  const room = Math.max(80, targetX - sourceX - 56);
  return (
    <>
      <path d={`${d}M${targetX - 11} ${targetY - 6}L${targetX - 2} ${targetY}L${targetX - 11} ${targetY + 6}`} className={s.line} />
      <path d={d} className={s.reach} />
      <EdgeLabelRenderer>
        <div className={`${s.when} nodrag nopan`} data-empty={!when || undefined} style={{ transform: `translate(-50%, -50%) translate(${mid.x}px, ${mid.y}px)`, maxWidth: writing.id === id ? undefined : room }}>
          {writing.id === id ? (
            <div className={s.write} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && writing.set(null)}>
              <TextField
                hideLabel
                autoFocus
                label={t("board.when", names)}
                value={when}
                onChange={(next) => change((c) => editLink(c, id, next), `link:${id}`)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && writing.set(null)}
              />
              <IconButton label={t("scene.unlink", { name: names.to })} icon={<X />} onPress={() => { writing.set(null); change((c) => removeLink(c, id)); }} />
            </div>
          ) : (
            <Button kind="quiet" aria-label={when ? undefined : t("board.when", names)} onPress={() => writing.set(id)}>{when || t("board.addWhen")}</Button>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
});

const nodeTypes = { scene: SceneNode };
const edgeTypes = { way: Way };

export function Board() {
  return (
    <ReactFlowProvider>
      <Paper />
    </ReactFlowProvider>
  );
}

function Paper() {
  const campaign = useCampaign((c) => c.campaign)!;
  const change = useCampaign((c) => c.change);
  const { scene: open, go } = useAddress();
  const flow = useReactFlow();
  const paper = useRef<HTMLElement>(null);
  const [writing, setWriting] = useState<Id | null>(null);
  const style = styleById(campaign.styleId);
  const { scenes, chapters, links } = campaign;

  // React Flow moves cards while they're dragged; the campaign hears of it when they're let go.
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(useMemo(() => place([], useCampaign.getState().campaign!), []));
  const [drawn, setDrawn] = useState({ scenes, chapters });
  if (drawn.scenes !== scenes || drawn.chapters !== chapters) {
    setDrawn({ scenes, chapters });
    setNodes(place(nodes, campaign));
  }
  const edges = useMemo<Edge[]>(() => links.map((l) => ({ id: l.id, source: l.from, target: l.to, type: "way" })), [links]);

  // A scene opened from elsewhere is brought into view, if it isn't there already.
  useEffect(() => {
    const at = open && useCampaign.getState().campaign?.scenes[open]?.at;
    if (!at) return;
    const { x, y, zoom } = flow.getViewport(), { clientWidth: width, clientHeight: height } = paper.current!;
    const left = at.x * zoom + x, top = at.y * zoom + y;
    if (left >= 0 && top >= 0 && left + WIDTH * zoom <= width && top + 90 * zoom <= height) return;
    void flow.setCenter(at.x + WIDTH / 2, at.y + 50, { zoom });
  }, [open, flow]);

  function connect({ source, target }: Connection) {
    change((c) => addLink(c, source, target));
    setWriting(useCampaign.getState().campaign!.links.find((l) => l.from === source && l.to === target)?.id ?? null);
  }
  function make(at?: { x: number; y: number }) {
    change((c) => {
      // In the chapter that is being written in, or the last one.
      const chapter = c.chapters.find((x) => open && x.sceneIds.includes(open)) ?? c.chapters.at(-1)!;
      const added = addScene(c, chapter.id, at ? { at } : {});
      markFresh(added.id);
      go({ scene: added.id });
      return added.campaign;
    });
  }
  function onDoubleClick(e: MouseEvent) {
    if (!(e.target as Element).classList.contains("react-flow__pane")) return;
    const { x, y } = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    make({ x: Math.round(x - WIDTH / 2), y: Math.round(y - 30) });
  }
  function onKeyDown(e: KeyboardEvent) {
    const card = e.target as HTMLElement;
    if (!card.classList.contains("react-flow__node")) return;
    const id = card.dataset["id"]!;
    const move = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
    if (move) change((c) => editScene(c, id, { at: { x: c.scenes[id]!.at.x + move[0]!, y: c.scenes[id]!.at.y + move[1]! } }), `scene:${id}:at`);
    else if (e.key === "Enter" || e.key === " ") go({ scene: id });
    else if (e.key === "Delete" || e.key === "Backspace") {
      const chosen = nodes.filter((n) => n.selected).map((n) => n.id);
      const going = chosen.includes(id) ? chosen : [id];
      const next = (card.nextElementSibling ?? card.previousElementSibling) as HTMLElement | null;
      if (open && going.includes(open)) go({ scene: null }, "replace");
      change((c) => going.reduce(removeScene, c));
      next?.focus();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }

  return (
    <section ref={paper} aria-label={t("board")} className={s.board} onDoubleClick={onDoubleClick} onKeyDown={onKeyDown}>
      <p id="board-keys" hidden>{t("board.keys")}</p>
      <Writing.Provider value={useMemo(() => ({ id: writing, set: setWriting }), [writing])}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onNodeClick={(_, node) => go({ scene: node.id })}
          onNodeDragStop={(_, __, moved) => change((c) => moved.reduce((x, n) => (x.scenes[n.id]!.at.x === n.position.x && x.scenes[n.id]!.at.y === n.position.y ? x : editScene(x, n.id, { at: n.position })), c))}
          onConnect={connect}
          connectionRadius={90}
          connectionLineStyle={{ stroke: "var(--gme-line-colour)", strokeWidth: "var(--gme-line)" }}
          edgesFocusable={false}
          disableKeyboardA11y
          deleteKeyCode={null}
          zoomOnDoubleClick={false}
          nodeDragThreshold={4}
          minZoom={0.2}
          maxZoom={1.5}
          fitView
          fitViewOptions={{ maxZoom: 1, padding: "8%" }}
        >
          {style.grid !== "none" && <Background variant={style.grid === "dots" ? BackgroundVariant.Dots : BackgroundVariant.Lines} gap={24} size={1.5} color="var(--gme-faint)" />}
          <Panel position="top-right" className={s.tools}>
            <IconButton label={t("outline.addScene")} icon={<Plus />} onPress={() => make()} />
            <IconButton label={t("board.zoomIn")} icon={<ZoomIn />} onPress={() => void flow.zoomIn()} />
            <IconButton label={t("board.zoomOut")} icon={<ZoomOut />} onPress={() => void flow.zoomOut()} />
            <IconButton label={t("board.fit")} icon={<Maximize />} onPress={() => void flow.fitView({ maxZoom: 1, padding: "8%" })} />
          </Panel>
          {nodes.length < 3 && <Panel position="bottom-left" className={s.help}>{t("board.help")}</Panel>}
        </ReactFlow>
      </Writing.Provider>
    </section>
  );
}

/** The campaign's scenes as cards, in the outline's order. What hasn't changed stays the same object. */
function place(before: Node[], c: Campaign): Node[] {
  const old = new Map(before.map((n) => [n.id, n]));
  const after = c.chapters.flatMap((chapter) => chapter.sceneIds).map((id) => {
    const { at } = c.scenes[id]!, was = old.get(id);
    if (was && was.position.x === at.x && was.position.y === at.y) return was;
    return {
      ...(was ?? { id, type: "scene", data: {}, domAttributes: { "aria-labelledby": `card-${id}`, "aria-describedby": "board-keys", "aria-roledescription": undefined } }),
      position: at,
    } as Node;
  });
  return after.length === before.length && after.every((n, i) => n === before[i]) ? before : after;
}
