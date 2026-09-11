type CardProps = {
  children: React.ReactNode;
};

function Card({ children }: CardProps) {
  return (
    <section>
      {children}
    </section>
  );
}

export default Card;