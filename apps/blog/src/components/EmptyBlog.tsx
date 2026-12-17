export default function EmptyBlog() {
  const topics = [
    "methods for managing context in long running agent loops",
    "how to make code review more pleasant for humans",
    "tmux workflows",
    "local first sync engines (event sourcing vs crdts)",
  ];

  return (
    <div className="empty-blog">
      <p className="message">
        i haven't finished any posts yet, but i'm currently thinking about:
      </p>
      <ul className="topics">
        {topics.map((topic) => (
          <li key={topic}>{topic}</li>
        ))}
      </ul>
    </div>
  );
}
