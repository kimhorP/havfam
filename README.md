# HavFam - a Family Relationship Title Identifier

A web-based tool to determine the **culturally correct title for your relatives**, designed for Cambodian-Chinese kinship rules. Titles depend on **generation, gender, age, and parent-side relationships**. You can also save relatives by name; saved names and titles stay in your browser on that device and are never sent anywhere.

Try it at [https://kimhorp.github.io/havfam/](https://kimhorp.github.io/havfam/).


## 🔹 Rules

**Parent’s Generation**

| Side | Relative              | Title | Spouse |
| ---- | --------------------- | ----- | ------ |
| Mom  | Older/Younger Brother | គូ    | គឹម    |
| Mom  | Sister                | អ៊ី     | ទ្រា   |
| Dad  | Younger Brother       | ចិក   | ស៊ីម    |
| Dad  | Older Brother         | បុិ   | អ៊ីម     |
| Dad  | Older/Younger Sister  | កូវ   | ទ្រា   |

**Your Generation**

| Gender | Older than you | Title | Spouse |
| ------ | -------------- | ----- | ------ |
| Male   | Yes            | ហ៊ា   | សោ    |
| Female | Yes            | ជែ    | និង   |


---

## 🔹 Run locally

The site is plain HTML, CSS, and JavaScript with no build step and no server.

```bash
git clone https://github.com/kimhorP/havfam.git
cd havfam
```

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).
