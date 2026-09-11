type FileCardProps = {
  name: string;
  size: string;
  onDelete?: () => void;
};

function FileCard({
  name,
  size,
  onDelete,
}: FileCardProps) {
  return (
    <article>
      <h3>{name}</h3>

      <p>{size}</p>

      {onDelete && (
        <button type="button" onClick={onDelete}>
          Delete
        </button>
      )}
    </article>
  );
}

export default FileCard;