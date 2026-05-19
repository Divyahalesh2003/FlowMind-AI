export const executeWorkflowAPI =
  async (
    nodes: any[],
    edges: any[]
  ) => {
    try {
      const response = await fetch(
        "http://localhost:5000/execute",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            nodes,
            edges,
          }),
        }
      );

      const data =
        await response.json();

      return data;
    } catch (error) {
      console.error(error);

      return {
        success: false,
      };
    }
  };