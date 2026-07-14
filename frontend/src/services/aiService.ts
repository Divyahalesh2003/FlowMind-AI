export async function generateAIFlowchart(
  prompt: string,
  layoutType?: string,
  direction?: string,
  optimizeEdges?: boolean
) {
  try {
    const apiBaseUrl =
      import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "";

    const response = await fetch(
      `${apiBaseUrl}/api/execute`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          prompt,
          layoutType: layoutType || undefined,
          direction: direction || undefined,
          optimizeEdges: optimizeEdges ?? undefined,
        }),
      }
    );

    const data = await response
      .json()
      .catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.error ||
          `AI request failed (${response.status})`
      );
    }

    return data;
  } catch (error) {
    throw error instanceof Error ? error : new Error("AI request failed");
  }
}

export async function applyLayout(
  nodes: any[],
  edges: any[],
  layoutType: string,
  direction: string,
  optimizeEdges?: boolean
) {
  try {
    const apiBaseUrl =
      import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "";

    const response = await fetch(
      `${apiBaseUrl}/api/apply-layout`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          nodes,
          edges,
          layoutType,
          direction,
          optimizeEdges,
        }),
      }
    );

    const data = await response
      .json()
      .catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.error ||
          `Layout request failed (${response.status})`
      );
    }

    return data;
  } catch (error) {
    throw error instanceof Error ? error : new Error("Layout request failed");
  }
}
