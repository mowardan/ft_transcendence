type CardProps = {
  children: React.ReactNode;
};

function Card({ children }: CardProps) {
  return (
    <section className="card bg-surface border border-border rounded-md shadow-sm p-4 mb-4">
      {children}
    </section>
  );
}

export default Card;
