import dagre from "dagre";

const dagreGraph =
  new dagre.graphlib.Graph();

dagreGraph.setDefaultEdgeLabel(
  () => ({})
);

const nodeWidth = 220;
const nodeHeight = 80;

export const getLayoutedElements =
  (
    nodes: any[],
    edges: any[]
  ) => {

    dagreGraph.setGraph({
      rankdir: "LR",

      nodesep: 80,

      ranksep: 180,

      marginx: 50,

      marginy: 50,
    });

    nodes.forEach((node) => {
      dagreGraph.setNode(
        node.id,
        {
          width:
            node.type === "main"
              ? 320
              : nodeWidth,

          height:
            node.type === "main"
              ? 100
              : nodeHeight,
        }
      );
    });

    edges.forEach((edge) => {
      dagreGraph.setEdge(
        edge.source,
        edge.target
      );
    });

    dagre.layout(dagreGraph);

    const layoutedNodes =
      nodes.map((node) => {

        const position =
          dagreGraph.node(
            node.id
          );

        return {
          ...node,

          sourcePosition:
            "right",

          targetPosition:
            "left",

          position: {
            x: position.x,
            y: position.y,
          },
        };
      });

    return {
      nodes: layoutedNodes,
      edges,
    };
  };