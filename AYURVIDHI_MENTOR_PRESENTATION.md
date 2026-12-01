# AyurVidhi Mentor Presentation Script

## 1. What to open first

Open the **Landing Page** at `/`.

Say:

> Good morning. I’m presenting AyurVidhi, a citation-grounded AI assistant for Ayurveda intellectual property and regulatory guidance.

## 2. Opening explanation

> Ayurvedic businesses often need answers about patents, licensing, biodiversity approval, traditional knowledge, trademarks, GI registration, and product classification. The information is spread across many legal documents and government portals, and the language is difficult to understand.
>
> AyurVidhi brings this information into one platform. It helps a user describe an Ayurvedic formulation, classifies the product, answers legal questions, shows the supporting sources, and escalates when the available evidence is insufficient.
>
> It provides guidance only, not legal advice.

## 3. Technology stack

> The frontend is built using React and Vite. The backend is built using Python and FastAPI.
>
> The main AI architecture is RAG, which means Retrieval-Augmented Generation. The AI does not answer only from general memory. It first searches our trusted legal knowledge base, then generates an answer using the retrieved legal passages.

Main technologies:

- **React** — user interface
- **Vite** — frontend development and build tool
- **Python** — backend logic
- **FastAPI** — API server
- **Gemini** — grounded answer generation
- **BM25** — keyword-based legal search
- **Chroma** — vector database for semantic search
- **Sentence embeddings** — understand meaning and similar questions
- **SQLite/database storage** — matters, questions, profiles, and saved records
- **JSON/API communication** — frontend and backend data exchange

## 4. Legal sources

Open the **Know the Laws** page or explain the corpus.

> The answer sources are not random internet content. We use a curated legal corpus made from official Acts, Rules, regulations, treaties, and protocols.

Important sources include:

- Patents Act, 1970
- Patents Rules, 2003
- Biological Diversity Act, 2002
- Biological Diversity Rules, 2024
- Drugs and Cosmetics Act, 1940
- Drugs and Cosmetics Rules, 1945
- FSSAI Ayurveda Aahara Regulations, 2022
- Trade Marks Act, 1999
- Geographical Indications Act, 1999
- Drugs and Magic Remedies Act, 1954
- TRIPS Agreement
- Convention on Biological Diversity
- Nagoya Protocol

Official source organisations include:

- India Code
- IP India
- CDSCO
- FSSAI
- WTO
- Convention on Biological Diversity

> The documents are processed, cleaned, divided into sections and clauses, and stored with metadata such as Act name, section number, jurisdiction, date, and official source link.

## 5. Start the live demonstration

### Page 1: Landing Page

> This is the starting page. The user chooses the jurisdiction, such as India or International, and starts the formulation classification process.

Navigate:

**Guidance Services → Classification**

## 6. Page 2: Formulation Classification

> This is the conversational classification page. The user describes the product in normal language instead of needing to know legal terms.

Type:

> I want to make an Ashwagandha capsule for stress and better sleep.

Explain:

> The chatbot extracts important facts from the description, such as intended use, ingredients, dosage form, and whether the formulation is based on a traditional text.

The **Formulation Passport** shows:

- Intended use
- Textual basis
- Name of the authoritative Ayurvedic text and formulation/verse reference
- Active substance type
- Dosage form
- Botanical ingredients
- Completion progress

## 7. How the chatbot asks questions

When the chatbot asks:

> Is this an exact traditional recipe from an authoritative text or a modern custom combination?

If the user confirms that it is classical, the chatbot should also ask:

> Which authoritative Ayurvedic text does it follow, and do you know the formulation or verse reference?

Answer:

> It is a modern custom combination, not an exact recipe from an authoritative Ayurvedic text. It contains Ashwagandha and is made as a capsule for stress relief and better sleep.

For a classical example, answer:

> It follows the Ashwagandha formulation in Charaka Samhita, Chikitsa Sthana, with the original ingredients and proportions unchanged.

Explain:

> The chatbot asks follow-up questions because the answer depends on these facts. A classical formulation and a new proprietary formulation may follow different legal pathways.
>
> The system uses slot-filling. Each user response updates the formulation profile. When enough information is available, the classifier assigns a category.

Possible categories:

- Classical Ayurvedic Medicine
- Patent / Proprietary Ayurvedic Medicine
- New Drug
- Phytopharmaceutical Drug
- Ayurveda Aahara / Nutraceutical
- Cosmetic

## 8. Final classification report

> This report gives a preliminary category, explains why it was selected, summarizes the practical implications, lists the supporting legal sources, and shows the available next steps.

The report is organized into four concise sections:

1. What category is your product?
2. What should you do?
3. How was this guidance supported?
4. What can you do next?

Each section uses short, actionable points. The sources section explains that AyurVidhi
retrieves relevant passages from its curated official legal corpus using keyword and
meaning-based search before generating the guidance.

Explain the buttons:

- **View final report** — opens the detailed result
- **Save to Matter** — saves the formulation
- **Ask Questions** — continues to legal questions

> The system does not claim 100% certainty. It provides evidence-based guidance and can escalate when the evidence is weak.

## 9. Ask the legal question

Click:

**Ask Questions**

Type:

> Can I patent this Ashwagandha formulation in India?

> Now the user asks a specific legal question after the product has been classified. The classification and formulation details are passed along with the question.

> Questions asking what the law says about a classical formulation, such as whether a recipe documented in Charaka Samhita is generally patentable, are answered with retrieved statutory guidance. The system escalates only fact-specific disputes such as infringement, liability, or freedom-to-operate opinions.

## 10. How the answer is generated

> The question first goes through retrieval. The system searches the legal corpus in two ways.

### BM25 search

> BM25 looks for important matching words, such as patent, Ashwagandha, traditional knowledge, and Section 3(p).

### Vector search

> Vector search looks for similar meaning, even if the user does not use exactly the same legal words.

> The BM25 and vector results are combined using hybrid retrieval. The best passages are then sent to the language model.

The process is:

```text
User question
→ Classification
→ BM25 keyword search
→ Chroma vector search
→ Hybrid ranking
→ Relevant legal passages
→ Gemini grounded generation
→ Citation filtering
→ Confidence check
→ Answer or escalation
```

## 11. Answer page

On the **Answer** page, say:

> The answer is designed to be easy to scan. It begins with a simple conclusion, followed by the important requirements, the next step, and the supporting legal sources.

Point out:

- **Preliminary guidance** or **Answered** badge
- Main conclusion
- What you need to check
- Next step
- Source cards
- View legal passage
- Open official source

> The legal passage is hidden until the user requests it. This keeps the interface readable while still preserving transparency.

## 12. Citations and safety

> The model is not allowed to invent a citation. A citation is displayed only if the corresponding passage was retrieved from the corpus.
>
> Each source card shows the section number, provision title, Act name, relevance, and links to the passage and official source.
>
> If the retrieved evidence is weak, the system does not guess. It marks the answer as preliminary or escalates it to a human facilitator.
>
> This is important because legal answers must be traceable and should not create false confidence.

## 13. ABS handling

Ask or mention:

> Do I need NBA approval before commercialising this formulation?

> If the question involves biological resources or traditional knowledge, AyurVidhi performs an additional ABS retrieval pass over the Biological Diversity Act and related Rules.
>
> ABS means Access and Benefit-Sharing. It deals with the use of biological resources and whether approval or benefit-sharing obligations may apply.

## 14. Matters page

Navigate:

**Resources → Your Matters**

> The Matters page is the saved workspace. Each matter represents one formulation.

Explain:

- Product name
- Formulation category
- Jurisdiction
- ABS status
- Number of questions
- Saved answers
- Compliance checklist
- Deadlines
- Drafts
- Attachments
- Activity history

> Instead of starting over, the user can return to the same formulation and continue asking questions.

## 15. Formulation Profile

Inside a matter, click:

**Open formulation profile**

> The formulation profile stores structured product information separately from the question interface.

The user can enter:

- Dosage form
- Key ingredients
- Intended use or claims
- Novelty
- Biological source

> This information is saved in the database and is automatically used as background for future questions in the matter.
>
> The legal answer still comes from the curated legal corpus. The profile only helps the system understand the specific product.

## 16. Confidence display

Point to **Confidence — latest**.

> This is not a claim that the AI is correct by a certain percentage. It is a source-match indicator showing how strongly the retrieved evidence matches the question.
>
> It is intentionally capped and should never be interpreted as 100% legal certainty.
>
> The final answer is still preliminary guidance and should be verified before filing, manufacturing, or commercialising a product.

## 17. Fee Calculator

Navigate:

**FAQs → Fee calculator**

> The Fee Calculator estimates statutory government fees for patent and GI applications.

Steps:

1. Choose **Patent** or **GI**
2. Select the applicant category
3. Select required services
4. Select renewal years if needed
5. Review the estimated total

> It uses official fee schedules and links to the official source. Attorney or agent fees are not included, and government fees may change.

## 18. End the demonstration

Return to the main page or remain on the answer page.

> To summarise, AyurVidhi helps a user move from a plain-language product description to a structured formulation classification, then to source-grounded legal guidance.
>
> Its main strength is traceability. The user can see where the answer came from, open the legal passage, visit the official source, and understand when the system is uncertain.
>
> The system is not replacing lawyers or government authorities. It is reducing the difficulty of finding and understanding the relevant legal information.

## Final 30-second pitch

> AyurVidhi is a citation-grounded RAG platform for Ayurveda IP and regulatory guidance. A user describes a formulation in simple language, and the system classifies it by extracting important product facts. When the user asks a legal question, AyurVidhi searches a curated corpus of official Indian and international laws using BM25 and vector retrieval. The best legal passages are given to Gemini to generate a plain-English answer with filtered citations. If reliable evidence is not available, the system escalates instead of guessing. Users can save formulations as Matters, maintain a formulation profile, review compliance information, calculate official fees, and open the original legal sources. The goal is simple: make complex Ayurveda legal guidance easier to understand, trace, and act on responsibly.
