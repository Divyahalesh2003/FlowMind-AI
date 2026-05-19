export async function generateAIFlowchart(
  prompt: string
) {
  try {
    const response = await fetch(
      "http://localhost:5000/api/execute",
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          prompt,
        }),
      }
    );

    console.log("STATUS:");
    console.log(response.status);

    const data = await response.json();

    console.log("AI DATA:");
    console.log(data);

    if (!response.ok) {
      throw new Error(
        data.error ||
          "AI request failed"
      );
    }

    return data;
  } catch (error) {
    console.log("FRONTEND AI ERROR:");
    console.log(error);

    throw error;
  }
}