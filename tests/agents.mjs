import test from "node:test";
import assert from "node:assert/strict";
import handler from "../runtime/api.mjs";
process.env.GEMINI_API_KEY = "mock-one";
process.env.GROQ_API_KEY = "mock-two";
const slide = { title: "Sample", layout: "Cover", lines: ["One detail"] };
async function api(kind, input = {}, provider = "Auto") {
  const req = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: { kind, input, provider },
  };
  const res = {
    setHeader() {},
    end(v) {
      this.data = JSON.parse(v);
    },
  };
  await handler(req, res);
  return res;
}
test("Unavailable primary falls back without leaking keys", async () => {
  let count = 0;
  global.fetch = async (url) => {
    count++;
    return url.includes("googleapis")
      ? new Response("", { status: 429 })
      : Response.json({
          choices: [
            { message: { content: JSON.stringify({ slides: [slide] }) } },
          ],
        });
  };
  let res = await api("draft", { count: 1 });
  assert.equal(res.statusCode, 200);
  assert.equal(res.data.provider, "Groq");
  assert.equal(count, 2);
  assert.ok(!JSON.stringify(res.data).includes("mock"));
});
test("Invalid count cannot silently replace the deck", async () => {
  global.fetch = async () =>
    Response.json({
      choices: [{ message: { content: JSON.stringify({ slides: [slide] }) } }],
    });
  assert.equal((await api("review", { count: 2 }, "Groq")).statusCode, 503);
});
test("Explicit provider stays pinned and bad requests are rejected", async () => {
  global.fetch = async (url) => {
    assert.ok(url.includes("googleapis"));
    return Response.json({
      candidates: [
        { content: { parts: [{ text: '{"plan":["Title","Conclusion"]}' }] } },
      ],
    });
  };
  assert.equal((await api("plan", { count: 2 }, "Gemini")).data.plan.length, 2);
  assert.equal((await api("other")).statusCode, 400);
});
test("legacy env auto-migrates and connection probe sends no source data",async()=>{
 process.env.GROQ_MODEL='llama-3.3-70b-versatile'
 let sent
 global.fetch=async(url,options)=>{sent=JSON.parse(options.body);return Response.json({choices:[{message:{content:'{"ok":true}'}}]})}
 const result=await api("test",{secret:"private source"},"Groq")
 assert.equal(result.data.ok,true);assert.equal(sent.model,'openai/gpt-oss-120b')
 assert.ok(!JSON.stringify(sent).includes('private source'))
})
test("reports both provider codes without reflecting their response bodies",async()=>{
 global.fetch=async url=>new Response('mock-one secret', {status:url.includes('googleapis')?429:403})
 const result=await api("plan",{count:5})
 assert.match(result.data.error,/Gemini.*429.*Groq.*403/)
 assert.ok(!result.data.error.includes('secret'))
})
test("Gemini structured outline and optional null fields",async()=>{
 const mock=data=>async()=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify(data)}]}}]})
 global.fetch=mock({plan:[{title:"Intro"}]})
 assert.deepEqual((await api("plan",{count:1},"Gemini")).data.plan,['Intro'])
 global.fetch=mock({slides:[{title:"Intro",layout:"Cover",lines:[],query:null}]})
 assert.equal((await api("draft",{count:1},"Gemini")).statusCode,200)
})
